'use client';

import { Button, useField } from '@payloadcms/ui';
import type { UIFieldClientComponent } from 'payload';
import React, { useCallback, useEffect, useState } from 'react';

const mutedHint = 'var(--theme-elevation-600, #5c5c5c)';

function relationshipId(value: unknown): string | null {
  if (!value) return null;
  if (typeof value === 'string') return value;
  if (typeof value === 'object' && value !== null && 'id' in value) {
    const id = (value as { id?: unknown }).id;
    return typeof id === 'string' ? id : null;
  }
  return null;
}

const EventMessageSendControls: UIFieldClientComponent = () => {
  const { value: eventValue } = useField<unknown>({ path: 'event' });
  const eventId = relationshipId(eventValue);
  const { value: cmsStatus } = useField<string>({ path: '_status' });
  const { value: sendStatus } = useField<string>({ path: 'sendStatus' });
  const { value: sentCount } = useField<number>({ path: 'sentCount' });
  const { value: failedCount } = useField<number>({ path: 'failedCount' });

  const [recipientCount, setRecipientCount] = useState<number | null>(null);
  const [loadingCount, setLoadingCount] = useState(false);
  const [status, setStatus] = useState<string>('');
  const [busy, setBusy] = useState<'test' | 'send' | null>(null);

  const docId =
    typeof window === 'undefined'
      ? null
      : (() => {
          const parts = window.location.pathname.split('/').filter(Boolean);
          const index = parts.indexOf('event-messages');
          const id = index >= 0 ? parts[index + 1] : null;
          if (!id || id === 'create') return null;
          return id;
        })();

  const refreshCount = useCallback(async () => {
    if (!eventId) {
      setRecipientCount(null);
      return;
    }
    setLoadingCount(true);
    try {
      const res = await fetch(
        `/api/event-messages/recipient-count?eventId=${encodeURIComponent(eventId)}`,
        { credentials: 'include' },
      );
      const data = (await res.json()) as { count?: number; error?: string };
      if (!res.ok) {
        throw new Error(data.error || 'Could not load recipient count');
      }
      setRecipientCount(typeof data.count === 'number' ? data.count : 0);
    } catch (error) {
      setRecipientCount(null);
      setStatus(
        error instanceof Error ? error.message : 'Could not load recipients',
      );
    } finally {
      setLoadingCount(false);
    }
  }, [eventId]);

  useEffect(() => {
    void refreshCount();
  }, [refreshCount]);

  const sendTest = async () => {
    if (!docId) return;
    setBusy('test');
    setStatus('');
    try {
      const res = await fetch('/api/event-messages/send-test', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: docId }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error || 'Test send failed');
      setStatus('Test email sent to your account address.');
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'Test send failed');
    } finally {
      setBusy(null);
    }
  };

  const sendAll = async () => {
    if (!docId) return;
    const count = recipientCount ?? 0;
    const ok = window.confirm(
      `Send this message to ${count} ticket holder${count === 1 ? '' : 's'}? Already-sent addresses are skipped; failed addresses are retried.`,
    );
    if (!ok) return;

    setBusy('send');
    setStatus('Sending started… refresh this page in a minute to see the log.');
    try {
      const res = await fetch('/api/event-messages/send', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: docId }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error || 'Could not start send');
      setStatus(
        'Send job started in the background. Refresh to see delivery log updates.',
      );
    } catch (error) {
      setStatus(
        error instanceof Error ? error.message : 'Could not start send',
      );
    } finally {
      setBusy(null);
    }
  };

  if (!docId) {
    return (
      <p style={{ margin: '16px 0', fontSize: '14px' }}>
        Save this message first to preview recipients or send.
      </p>
    );
  }

  return (
    <div
      style={{
        margin: '20px 0',
        padding: '16px',
        border: '1px solid var(--theme-elevation-150)',
        borderRadius: '4px',
      }}
    >
      <p style={{ margin: '0 0 12px', fontSize: '14px' }}>
        <strong>Recipients:</strong>{' '}
        {loadingCount
          ? 'Counting…'
          : recipientCount === null
            ? '—'
            : `${recipientCount} paid ticket holder${recipientCount === 1 ? '' : 's'}`}
      </p>
      {sendStatus === 'sending' ? (
        <p style={{ margin: '0 0 12px', fontSize: '14px', color: '#8a6d00' }}>
          Status: sending in progress…
        </p>
      ) : null}
      {(sentCount ?? 0) > 0 || (failedCount ?? 0) > 0 ? (
        <p style={{ margin: '0 0 12px', fontSize: '14px' }}>
          Log: {sentCount ?? 0} sent, {failedCount ?? 0} failed
        </p>
      ) : null}
      {cmsStatus === 'draft' ? (
        <p style={{ margin: '0 0 12px', fontSize: '14px', color: mutedHint }}>
          Save as draft anytime. <strong>Publish</strong> before sending to
          ticket holders. Test email uses your latest saved copy.
        </p>
      ) : null}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
        <Button
          buttonStyle="secondary"
          disabled={busy !== null || sendStatus === 'sending'}
          onClick={() => void sendTest()}
        >
          {busy === 'test' ? 'Sending…' : 'Send test to me'}
        </Button>
        <Button
          disabled={
            busy !== null ||
            sendStatus === 'sending' ||
            cmsStatus !== 'published' ||
            !eventId ||
            (recipientCount ?? 0) === 0
          }
          onClick={() => void sendAll()}
        >
          {busy === 'send' ? 'Starting…' : 'Send to ticket holders'}
        </Button>
      </div>
      {status ? (
        <p style={{ margin: '12px 0 0', fontSize: '13px' }}>{status}</p>
      ) : null}
    </div>
  );
};

export default EventMessageSendControls;
