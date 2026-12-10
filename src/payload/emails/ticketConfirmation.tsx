import { render } from 'react-email';

import type { EventNoticeEmailProps } from './EventNoticeEmail';
import { EventNoticeEmail } from './EventNoticeEmail';
import type { OrderConfirmationEmailProps } from './OrderConfirmationEmail';
import { OrderConfirmationEmail } from './OrderConfirmationEmail';
import {
  TicketConfirmationEmail,
  type TicketConfirmationEmailProps,
} from './TicketConfirmationEmail';
import type { TicketQrFollowupEmailProps } from './TicketQrFollowupEmail';
import { TicketQrFollowupEmail } from './TicketQrFollowupEmail';

export async function ticketConfirmationHtml(
  props: TicketConfirmationEmailProps,
): Promise<string> {
  return render(<TicketConfirmationEmail {...props} />);
}

export async function ticketQrFollowupHtml(
  props: TicketQrFollowupEmailProps,
): Promise<string> {
  return render(<TicketQrFollowupEmail {...props} />);
}

export async function orderConfirmationHtml(
  props: OrderConfirmationEmailProps,
): Promise<string> {
  return render(<OrderConfirmationEmail {...props} />);
}

export async function eventNoticeHtml(
  props: EventNoticeEmailProps,
): Promise<string> {
  return render(<EventNoticeEmail {...props} />);
}

export function newTicketSaleHtml(args: {
  ticketSummary: string;
  customerNotes?: string;
}): string {
  return `
      <h2>New Ticket Sale</h2>
      <p>New tickets have been sold:</p>
      <pre style="background: #f5f5f5; padding: 15px; border-radius: 5px; font-family: monospace;">${args.ticketSummary}</pre>
      ${args.customerNotes ? `<p>Customer Notes: ${args.customerNotes}</p>` : ''}
    `;
}
