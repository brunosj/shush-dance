import QRCode from 'qrcode';

import { getLocalPayload } from '../../../_api/localPayload';
import { TicketView } from './TicketView';

type Admission = {
  token?: string;
  holderName?: string | null;
  tierName?: string | null;
  scannedAt?: string | null;
};

export default async function TicketPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const payload = await getLocalPayload();
  const sales = await payload.find({
    collection: 'ticket-sales',
    where: { 'admissions.token': { equals: token } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  });
  const sale = sales.docs[0] as
    | {
        eventTitle?: string | null;
        eventDate?: string | null;
        eventLocation?: string | null;
        admissions?: Admission[];
        status?: string;
        paymentStatus?: string;
      }
    | undefined;
  const admission = sale?.admissions?.find((row) => row.token === token);
  const closed =
    sale?.status === 'refunded' ||
    sale?.status === 'cancelled' ||
    sale?.paymentStatus === 'refunded';
  const qr =
    admission?.token && !closed
      ? await QRCode.toDataURL(admission.token, {
          width: 560,
          margin: 2,
          errorCorrectionLevel: 'M',
        })
      : null;

  return (
    <main className="page-pad mx-auto w-full max-w-md px-4 pb-12">
      {!admission ? (
        <TicketView missing />
      ) : (
        <TicketView
          eventTitle={sale?.eventTitle}
          holderName={admission.holderName}
          tierName={admission.tierName}
          eventDate={sale?.eventDate}
          eventLocation={sale?.eventLocation}
          qr={qr}
          scannedAt={admission.scannedAt}
          closed={closed}
        />
      )}
    </main>
  );
}
