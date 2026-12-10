import { previewProps, previewQr } from './ticket-confirmation.preview';
import { TicketConfirmationEmail } from './TicketConfirmationEmail';

const holders = ['Bruno SJ', 'Ada Klein', 'Miles Okonkwo'];

export default function TicketConfirmationThreePreview() {
  return (
    <TicketConfirmationEmail
      {...previewProps}
      lines={[{ name: 'Regular Ticket', quantity: 3, total: '€75.00' }]}
      receipt={{
        ...previewProps.receipt,
        subtotal: '€70.08',
        vat: '€4.92',
        total: '€75.00',
      }}
      passes={holders.map((holderName, index) => ({
        cid: `preview-${index + 1}`,
        holderName,
        tierName: 'Regular Ticket',
        url: `https://shush.dance/t/preview-ticket-${index + 1}`,
        imageSrc: previewQr,
      }))}
    />
  );
}
