import { pullDoorCheckins, retryPendingDoorTickets } from './ticketDoor';

let started = false;

export function setupPretixDoorCron(): void {
  if (started) return;
  if (process.env.NEXT_PHASE === 'phase-production-build') return;
  if (!process.env.PRETIX_API_TOKEN) return;
  started = true;

  const tick = async () => {
    try {
      await retryPendingDoorTickets();
      await pullDoorCheckins();
    } catch (error) {
      console.error('[ticket-door] cron failed:', error);
    }
  };

  setTimeout(tick, 30_000);
  setInterval(tick, 2 * 60 * 1000);
}
