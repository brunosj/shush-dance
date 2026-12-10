# Door runbook

pretixSCAN is the door app. The shop stays on shush.dance. A paid sale is copied to https://door.shush.dance, and the QR code in the confirmation email is what the phone scans.

In the CMS, turn on **QR door check-in** on the event (Tickets tab) before sales should get QR codes and pretix copies. Leave it off for list-at-the-door-only nights.

If QR was enabled after some people already bought, use **Sync door list** on the event, then **Send QR follow-up** to email buyers who never received a QR message (`qrEmailSent` still off). Use **Send test to me** first.

## Before doors

1. Open pretixSCAN and pick tonight’s event.
2. Download the orders while the phone has a connection.
3. Leave automatic sync on.
4. Use one phone per entrance. Two phones that are both offline can each accept the same code until they sync.
5. On the ticket sales dashboard, check that no paid order says “not on the door list.” A pending order is retried every two minutes. The buyer already has their QR code, and the phone accepts it only after the copy succeeds.

## During the night

- Online mode asks pretix on every scan, so a ticket bought a moment ago is already valid.
- Offline mode uses the downloaded list. A late sale appears on the next sync, usually within a few minutes, while the app is open and the phone has a signal.
- With no signal, a new ticket stays unknown until the phone is online again.
- One QR code admits one person. Keep one entrance phone online if people are still buying.

## After a refund

A Stripe refund, or marking the sale refunded or cancelled in Payload, cancels the pretix order. The next scan should be red. A phone that is offline keeps the old green result until it syncs.
