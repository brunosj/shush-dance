import type { Payload } from 'payload';

import { eventNoticeHtml } from '../emails/ticketConfirmation';
import type { Event, EventMessage } from '../payload-types';
import { serializeRichTextToHtml } from '../utils/ticketEmailFooter';
import { listPaidHoldersForEvent } from './eventMessageRecipients';

type DeliveryLogEntry = NonNullable<EventMessage['deliveryLog']>[number];

function eventIdFromValue(event: string | Event | null | undefined): string {
  if (!event) return '';
  if (typeof event === 'string') return event;
  return event.id;
}

async function loadEventMessage(
  payload: Payload,
  messageId: string,
  mode: 'draft' | 'published',
): Promise<EventMessage> {
  // `typescript.declare` is off, so findByID is untyped and `draft` is rejected
  // unless the call is asserted.
  const doc = await payload.findByID({
    collection: 'event-messages',
    id: messageId,
    depth: 1,
    draft: mode === 'draft',
  } as never);
  return doc as EventMessage;
}

async function loadEventDoc(
  payload: Payload,
  eventRef: string | Event,
): Promise<Event> {
  if (typeof eventRef === 'object') return eventRef;
  const doc = await payload.findByID({
    collection: 'events',
    id: eventRef,
    depth: 0,
  } as never);
  return doc as Event;
}

function mergeLogEntry(
  log: DeliveryLogEntry[],
  entry: DeliveryLogEntry,
): DeliveryLogEntry[] {
  const next = log.filter(
    (row) => row.email.toLowerCase() !== entry.email.toLowerCase(),
  );
  next.push(entry);
  return next;
}

function countStatuses(log: DeliveryLogEntry[]) {
  let sentCount = 0;
  let failedCount = 0;
  for (const row of log) {
    if (row.status === 'sent') sentCount += 1;
    else if (row.status === 'failed') failedCount += 1;
  }
  return { sentCount, failedCount };
}

function bodyHtmlFromMessage(body: EventMessage['body']): string {
  return serializeRichTextToHtml(
    body as Parameters<typeof serializeRichTextToHtml>[0],
  );
}

function requireSubject(subject: string | null | undefined): string {
  const trimmed = String(subject || '').trim();
  if (!trimmed) throw new Error('Subject is required');
  return trimmed;
}

export async function buildEventNoticeHtmlForRecipient(args: {
  firstName: string;
  event: Event;
  body: EventMessage['body'];
  subject: string;
}): Promise<string> {
  return eventNoticeHtml({
    firstName: args.firstName,
    eventTitle: args.event.title,
    eventDate: args.event.date,
    eventLocation: args.event.location,
    bodyHtml: bodyHtmlFromMessage(args.body),
    previewText: args.subject,
  });
}

export async function sendEventMessageTest(
  payload: Payload,
  messageId: string,
  adminEmail: string,
  adminFirstName: string,
): Promise<void> {
  const doc = await loadEventMessage(payload, messageId, 'draft');
  const eventDoc = await loadEventDoc(payload, doc.event);
  const subject = requireSubject(doc.subject);

  const html = await buildEventNoticeHtmlForRecipient({
    firstName: adminFirstName,
    event: eventDoc,
    body: doc.body,
    subject,
  });

  await payload.sendEmail({
    to: adminEmail,
    from: `SHUSH <${process.env.SMTP_USER}>`,
    replyTo: 'SHUSH <hello@shush.dance>',
    subject: `[Test] ${subject}`,
    html,
  });
}

export async function processEventMessageSend(
  payload: Payload,
  messageId: string,
): Promise<void> {
  const doc = await loadEventMessage(payload, messageId, 'published');

  if (doc._status !== 'published') {
    throw new Error('Message must be published before sending');
  }

  const eventId = eventIdFromValue(doc.event);
  if (!eventId) {
    await payload.update({
      collection: 'event-messages',
      id: messageId,
      data: { sendStatus: 'draft' },
    });
    throw new Error('Event is required');
  }

  const eventDoc = await loadEventDoc(payload, doc.event);
  const subject = requireSubject(doc.subject);

  const recipients = await listPaidHoldersForEvent(payload, eventId);
  let deliveryLog: DeliveryLogEntry[] = Array.isArray(doc.deliveryLog)
    ? [...doc.deliveryLog]
    : [];

  const alreadySent = new Set(
    deliveryLog
      .filter((row) => row.status === 'sent')
      .map((row) => row.email.toLowerCase()),
  );

  await payload.update({
    collection: 'event-messages',
    id: messageId,
    data: {
      sendStatus: 'sending',
      recipientCount: recipients.length,
    },
  });

  const bodyHtml = bodyHtmlFromMessage(doc.body);

  for (const recipient of recipients) {
    if (alreadySent.has(recipient.email)) continue;

    const html = await eventNoticeHtml({
      firstName: recipient.firstName,
      eventTitle: eventDoc.title,
      eventDate: eventDoc.date,
      eventLocation: eventDoc.location,
      bodyHtml,
      previewText: subject,
    });

    try {
      await payload.sendEmail({
        to: recipient.email,
        from: `SHUSH <${process.env.SMTP_USER}>`,
        replyTo: 'SHUSH <hello@shush.dance>',
        subject,
        html,
      });
      deliveryLog = mergeLogEntry(deliveryLog, {
        email: recipient.email,
        status: 'sent',
        sentAt: new Date().toISOString(),
      });
    } catch (error) {
      deliveryLog = mergeLogEntry(deliveryLog, {
        email: recipient.email,
        status: 'failed',
        error: error instanceof Error ? error.message : 'Send failed',
        sentAt: new Date().toISOString(),
      });
    }

    const { sentCount, failedCount } = countStatuses(deliveryLog);
    await payload.update({
      collection: 'event-messages',
      id: messageId,
      data: {
        deliveryLog,
        sentCount,
        failedCount,
      },
    });
  }

  const { sentCount, failedCount } = countStatuses(deliveryLog);
  await payload.update({
    collection: 'event-messages',
    id: messageId,
    data: {
      sendStatus: 'sent',
      sentCount,
      failedCount,
      recipientCount: recipients.length,
      completedAt: new Date().toISOString(),
    },
  });
}
