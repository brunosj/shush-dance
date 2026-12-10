import { previewProps, previewQr } from './ticket-confirmation.preview';
import { TicketQrFollowupEmail } from './TicketQrFollowupEmail';

export default function TicketQrFollowupPreview() {
  return (
    <TicketQrFollowupEmail
      {...previewProps}
      passes={previewProps.passes.map((pass) => ({
        ...pass,
        imageSrc: previewQr,
      }))}
    />
  );
}
