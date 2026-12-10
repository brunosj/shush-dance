import type { Endpoint, PayloadRequest } from 'payload';

import { checkRole } from '../collections/Users/checkRole';
import { listPaidHoldersForEvent } from '../services/eventMessageRecipients';
import {
  processEventMessageSend,
  sendEventMessageTest,
} from '../services/sendEventMessage';

function requireAdmin(req: PayloadRequest): Response | null {
  if (!req.user || !checkRole(['admin'], req.user)) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  }
  return null;
}

// Paths are relative to the `event-messages` collection (see EventMessages/index.ts).
export const eventMessageRecipientCountEndpoint: Endpoint = {
  path: '/recipient-count',
  method: 'get',
  handler: async (req) => {
    const denied = requireAdmin(req);
    if (denied) return denied;

    const eventId = req.searchParams.get('eventId')?.trim();
    if (!eventId) {
      return Response.json({ error: 'eventId is required' }, { status: 400 });
    }

    const recipients = await listPaidHoldersForEvent(req.payload, eventId);
    return Response.json({ count: recipients.length });
  },
};

export const eventMessageSendTestEndpoint: Endpoint = {
  path: '/send-test',
  method: 'post',
  handler: async (req) => {
    const denied = requireAdmin(req);
    if (denied) return denied;

    const body = (await req.json()) as { id?: string };
    const id = body.id?.trim();
    if (!id) {
      return Response.json({ error: 'id is required' }, { status: 400 });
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
      await sendEventMessageTest(req.payload, id, adminEmail, adminFirstName);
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

const activeSends = new Set<string>();

export const eventMessageSendEndpoint: Endpoint = {
  path: '/send',
  method: 'post',
  handler: async (req) => {
    const denied = requireAdmin(req);
    if (denied) return denied;

    const body = (await req.json()) as { id?: string };
    const id = body.id?.trim();
    if (!id) {
      return Response.json({ error: 'id is required' }, { status: 400 });
    }

    const doc = await req.payload.findByID({
      collection: 'event-messages',
      id,
      depth: 0,
    });

    if (!doc.event) {
      return Response.json({ error: 'Event is required' }, { status: 400 });
    }
    if (!String(doc.subject || '').trim()) {
      return Response.json({ error: 'Subject is required' }, { status: 400 });
    }
    if (doc._status !== 'published') {
      return Response.json(
        { error: 'Publish this message before sending to ticket holders.' },
        { status: 400 },
      );
    }

    if (doc.sendStatus === 'sending' || activeSends.has(id)) {
      return Response.json(
        { error: 'A send is already in progress for this message' },
        { status: 409 },
      );
    }

    activeSends.add(id);
    void processEventMessageSend(req.payload, id)
      .catch((error) => {
        console.error(`Event message send failed (${id}):`, error);
        return req.payload
          .update({
            collection: 'event-messages',
            id,
            data: { sendStatus: 'draft' },
          })
          .catch(() => undefined);
      })
      .finally(() => {
        activeSends.delete(id);
      });

    return Response.json({ ok: true, started: true }, { status: 202 });
  },
};
