import type { Endpoint, PayloadRequest } from 'payload';

import { checkRole } from '../collections/Users/checkRole';
import {
  countQrFollowupEligible,
  processEventQrFollowupSend,
  sendEventQrFollowupTest,
  syncEventDoorList,
} from '../services/sendEventQrFollowup';

function requireAdmin(req: PayloadRequest): Response | null {
  if (!req.user || !checkRole(['admin'], req.user)) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  }
  return null;
}

// Paths are relative to the `events` collection (see Events/index.ts endpoints).
export const eventQrFollowupCountEndpoint: Endpoint = {
  path: '/qr-followup-count',
  method: 'get',
  handler: async (req) => {
    const denied = requireAdmin(req);
    if (denied) return denied;

    const eventId = req.searchParams.get('eventId')?.trim();
    if (!eventId) {
      return Response.json({ error: 'eventId is required' }, { status: 400 });
    }

    const counts = await countQrFollowupEligible(req.payload, eventId);
    return Response.json(counts);
  },
};

export const eventQrFollowupSyncDoorEndpoint: Endpoint = {
  path: '/qr-followup-sync-door',
  method: 'post',
  handler: async (req) => {
    const denied = requireAdmin(req);
    if (denied) return denied;

    const body = (await req.json()) as { eventId?: string };
    const eventId = body.eventId?.trim();
    if (!eventId) {
      return Response.json({ error: 'eventId is required' }, { status: 400 });
    }

    try {
      const result = await syncEventDoorList(req.payload, eventId);
      const counts = await countQrFollowupEligible(req.payload, eventId);
      return Response.json({ ok: true, ...result, counts });
    } catch (error) {
      return Response.json(
        {
          error: error instanceof Error ? error.message : 'Sync failed',
        },
        { status: 400 },
      );
    }
  },
};

export const eventQrFollowupSendTestEndpoint: Endpoint = {
  path: '/qr-followup-send-test',
  method: 'post',
  handler: async (req) => {
    const denied = requireAdmin(req);
    if (denied) return denied;

    const body = (await req.json()) as { eventId?: string };
    const eventId = body.eventId?.trim();
    if (!eventId) {
      return Response.json({ error: 'eventId is required' }, { status: 400 });
    }

    const adminEmail = req.user?.email?.trim();
    if (!adminEmail) {
      return Response.json(
        { error: 'Your user account has no email address' },
        { status: 400 },
      );
    }
    const adminFirstName = req.user?.name?.trim().split(/\s+/)[0] || 'friend';

    try {
      await sendEventQrFollowupTest(
        req.payload,
        eventId,
        adminEmail,
        adminFirstName,
      );
      return Response.json({ ok: true });
    } catch (error) {
      return Response.json(
        {
          error: error instanceof Error ? error.message : 'Test send failed',
        },
        { status: 400 },
      );
    }
  },
};

const activeQrFollowupSends = new Set<string>();

export const eventQrFollowupSendEndpoint: Endpoint = {
  path: '/qr-followup-send',
  method: 'post',
  handler: async (req) => {
    const denied = requireAdmin(req);
    if (denied) return denied;

    const body = (await req.json()) as { eventId?: string };
    const eventId = body.eventId?.trim();
    if (!eventId) {
      return Response.json({ error: 'eventId is required' }, { status: 400 });
    }

    const event = await req.payload.findByID({
      collection: 'events',
      id: eventId,
      depth: 0,
    });

    if (!event.doorQrCheckIn) {
      return Response.json(
        { error: 'Turn on QR door check-in for this event first' },
        { status: 400 },
      );
    }

    if (
      event.qrFollowupSendStatus === 'sending' ||
      activeQrFollowupSends.has(eventId)
    ) {
      return Response.json(
        { error: 'A QR follow-up send is already in progress for this event' },
        { status: 409 },
      );
    }

    activeQrFollowupSends.add(eventId);
    void processEventQrFollowupSend(req.payload, eventId)
      .catch((error) => {
        console.error(`QR follow-up send failed (${eventId}):`, error);
        return req.payload
          .update({
            collection: 'events',
            id: eventId,
            data: { qrFollowupSendStatus: 'draft' },
            overrideAccess: true,
          })
          .catch(() => undefined);
      })
      .finally(() => {
        activeQrFollowupSends.delete(eventId);
      });

    return Response.json({ ok: true, started: true }, { status: 202 });
  },
};
