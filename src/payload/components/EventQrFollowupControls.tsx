'use client';

import { Button, useField } from '@payloadcms/ui';
import type { UIFieldClientComponent } from 'payload';
import React, { useCallback, useEffect, useState } from 'react';

type Counts = {
  paidSales: number;
  readyToSend: number;
  alreadySent: number;
  needsDoorCodes: number;
};

const EventQrFollowupControls: UIFieldClientComponent = () => {
  const { value: doorQr } = useField<boolean>({ path: 'doorQrCheckIn' });
  const { value: sendStatus } = useField<string>({
    path: 'qrFollowupSendStatus',
  });
  const { value: sentCount } = useField<number>({
    path: 'qrFollowupSentCount',
  });
  const { value: failedCount } = useField<number>({
    path: 'qrFollowupFailedCount',
  });
  const { value: skippedCount } = useField<number>({
    path: 'qrFollowupSkippedCount',
  });

  const [counts, setCounts] = useState<Counts | null>(null);
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState<'test' | 'send' | 'sync' | null>(null);

  const eventId =
    typeof window === 'undefined'
      ? null
      : (() => {
          const parts = window.location.pathname.split('/').filter(Boolean);
          const index = parts.indexOf('events');
          const id = index >= 0 ? parts[index + 1] : null;
          if (!id || id === 'create') return null;
          return id;
        })();

  const refreshCounts = useCallback(async () => {
    if (!eventId) {
      setCounts(null);
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(
        `/api/events/qr-followup-count?eventId=${encodeURIComponent(eventId)}`,
        { credentials: 'include' },
      );
      const data = (await res.json()) as Counts & { error?: string };
      if (!res.ok) throw new Error(data.error || 'Could not load counts');
      setCounts(data);
    } catch (error) {
      setCounts(null);
      setStatus(
        error instanceof Error ? error.message : 'Could not load counts',
      );
    } finally {
      setLoading(false);
    }
  }, [eventId]);

  useEffect(() => {
    void refreshCounts();
  }, [refreshCounts]);

  const syncDoor = async () => {
    if (!eventId) return;
    setBusy('sync');
    setStatus('');
    try {
      const res = await fetch('/api/events/qr-followup-sync-door', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ eventId }),
      });
      const data = (await res.json()) as {
        error?: string;
        synced?: number;
      };
      if (!res.ok) throw new Error(data.error || 'Sync failed');
      setStatus(
        `Door list sync ran for ${data.synced ?? 'all'} paid sales. Refresh counts below.`,
      );
      await refreshCounts();
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'Sync failed');
    } finally {
      setBusy(null);
    }
  };

  const sendTest = async () => {
    if (!eventId) return;
    setBusy('test');
    setStatus('');
    try {
      const res = await fetch('/api/events/qr-followup-send-test', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ eventId }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error || 'Test send failed');
      setStatus(
        'Test follow-up sent to your account email (uses the first paid sale on this event).',
      );
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'Test send failed');
    } finally {
      setBusy(null);
    }
  };

  const sendAll = async () => {
    if (!eventId) return;
    const ready = counts?.readyToSend ?? 0;
    const ok = window.confirm(
      `Send QR follow-up to ${ready} ticket sale${ready === 1 ? '' : 's'}? Sales that already have QR email are skipped.`,
    );
    if (!ok) return;

    setBusy('send');
    setStatus('Sending started… refresh this page to see progress.');
    try {
      const res = await fetch('/api/events/qr-followup-send', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ eventId }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error || 'Could not start send');
      setStatus(
        'Send job started in the background. Refresh to see sent / failed counts.',
      );
    } catch (error) {
      setStatus(
        error instanceof Error ? error.message : 'Could not start send',
      );
    } finally {
      setBusy(null);
    }
  };

  if (!eventId) {
    return (
      <p style={{ margin: '16px 0', fontSize: '14px' }}>
        Save this event first to send QR follow-up emails.
      </p>
    );
  }

  if (!doorQr) {
    return (
      <p style={{ margin: '16px 0', fontSize: '14px' }}>
        Turn on <strong>QR door check-in</strong> above, sync the door list,
        then use these controls.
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
      <p style={{ margin: '0 0 8px', fontSize: '14px', fontWeight: 600 }}>
        QR follow-up email
      </p>
      <p style={{ margin: '0 0 12px', fontSize: '13px' }}>
        Sends the door-code template to buyers who have not received a QR email
        yet (one mail per ticket sale).
      </p>
      {loading ? (
        <p style={{ margin: '0 0 12px', fontSize: '14px' }}>Loading counts…</p>
      ) : counts ? (
        <ul
          style={{ margin: '0 0 12px', fontSize: '14px', paddingLeft: '18px' }}
        >
          <li>{counts.paidSales} paid sales</li>
          <li>{counts.readyToSend} ready to send</li>
          <li>
            {counts.needsDoorCodes} still need door codes (run sync first)
          </li>
          <li>{counts.alreadySent} already sent QR email</li>
        </ul>
      ) : null}
      {sendStatus === 'sending' ? (
        <p style={{ margin: '0 0 12px', fontSize: '14px', color: '#8a6d00' }}>
          Status: sending in progress…
        </p>
      ) : null}
      {(sentCount ?? 0) > 0 ||
      (failedCount ?? 0) > 0 ||
      (skippedCount ?? 0) > 0 ? (
        <p style={{ margin: '0 0 12px', fontSize: '14px' }}>
          Last run: {sentCount ?? 0} sent, {failedCount ?? 0} failed,{' '}
          {skippedCount ?? 0} skipped
        </p>
      ) : null}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
        <Button
          buttonStyle="secondary"
          disabled={busy !== null || sendStatus === 'sending'}
          onClick={() => void syncDoor()}
        >
          {busy === 'sync' ? 'Syncing…' : 'Sync door list'}
        </Button>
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
            (counts?.readyToSend ?? 0) === 0
          }
          onClick={() => void sendAll()}
        >
          {busy === 'send' ? 'Starting…' : 'Send QR follow-up'}
        </Button>
      </div>
      {status ? (
        <p style={{ margin: '12px 0 0', fontSize: '13px' }}>{status}</p>
      ) : null}
    </div>
  );
};

export default EventQrFollowupControls;
