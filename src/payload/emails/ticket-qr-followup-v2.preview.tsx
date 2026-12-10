import { previewProps, previewQr } from './ticket-confirmation.preview';
import { TicketQrFollowupEmailV2 } from './TicketQrFollowupEmailV2';

export default function TicketQrFollowupV2Preview() {
  return (
    <TicketQrFollowupEmailV2
      {...previewProps}
      passes={previewProps.passes.map((pass) => ({
        ...pass,
        imageSrc: previewQr,
      }))}
    />
  );
}
