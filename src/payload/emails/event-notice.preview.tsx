import { EventNoticeEmail } from './EventNoticeEmail';

export default function EventNoticePreview() {
  return (
    <EventNoticeEmail
      firstName="Bruno"
      eventTitle="SHUSH presents Kahil El'Zabar & Isaiah Collier"
      eventDate="2026-12-11"
      eventLocation="Secret Location (U+S Jannowitzbrücke)"
      previewText="Doors and arrival"
      bodyHtml={`<p style="margin: 0 0 14px; font-size: 16px; line-height: 1.6;">The doors open at <strong>22:00</strong>. Please bring a valid ID matching your ticket.</p><p style="margin: 0 0 14px; font-size: 16px; line-height: 1.6;">The venue is cashless — card only at the bar.</p>`}
    />
  );
}
