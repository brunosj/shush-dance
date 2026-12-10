import {
  TicketConfirmationEmail,
  type TicketConfirmationEmailProps,
} from './TicketConfirmationEmail';

export const previewQr =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAARgAAAEYCAYAAACHjumMAAAAAklEQVR4AewaftIAAAUiSURBVO3BUYpjiREEwKxC979yeWD+DAtPNklLvREx90cACjYAJRuAkg1AyQagZANQsgEo2QCUbABKNgAlG4CSDUDJBqBkA1CyASjZAJRsAEo2ACUbgJINQMkGoGQDULIBKHmlaGbC++4u32Zm8tTdpWVmwvvuLg0bgJINQMkGoGQDULIBKNkAlGwASjYAJRuAkg1AySsf4u7ym81Mvs3M5Km7y7e5u/xmM5OftgEo2QCUbABKNgAlG4CSDUDJBqBkA1CyASjZAJS88oVmJp/g7vLTZibvuLs8dXdpmJk8dXf5BDOTT3B3+SYbgJINQMkGoGQDULIBKNkAlGwASjYAJRuAkg1AySv8q8xMnrq7wP9jA1CyASjZAJRsAEo2ACUbgJINQMkGoGQDULIBKNkAlLwC/2Bm8tTdBf7bBqBkA1CyASjZAJRsAEo2ACUbgJINQMkGoGQDUPLKF7q78L+5u/C+uwvv2wCUbABKNgAlG4CSDUDJBqBkA1CyASjZAJRsAEpe+RAzEz7LzOSpu8u3mZnQtQEo2QCUbABKNgAlG4CSDUDJBqBkA1CyASjZAJS8UnR34bPMTJ66u3ybuwufYwNQsgEo2QCUbABKNgAlG4CSDUDJBqBkA1CyASh5pWhm8tTd5amZyW92d3nq7vKOmclTM5NvMzP5ze4u32QDULIBKNkAlGwASjYAJRuAkg1AyQagZANQsgEo2QCUvPIhZiYNd5d3zEwa7i4NM5OWu8tTM5On7i5PzUy+zd3lqZnJO2YmDXeXhg1AyQagZANQsgEo2QCUbABKNgAlG4CSDUDJBqDklQ9xd/k2d5enZiZP3V1+s5lJy93lqZnJU3eXhrvLO2YmT91dftoGoGQDULIBKNkAlGwASjYAJRuAkg1AyQagZANQ8sqHmJk03F3ecXdpuLs8NTN56u7yjpkJf91dnpqZfIK7yzfZAJRsAEo2ACUbgJINQMkGoGQDULIBKNkAlGwASl75EHeXhplJy93lqZkJfTOTp+4uT91deN8GoGQDULIBKNkAlGwASjYAJRuAkg1AyQagZANQMvdH+Fozk5a7y0+bmbzj7tIwM/nN7i4NG4CSDUDJBqBkA1CyASjZAJRsAEo2ACUbgJINQMkGoGTuj5TMTHjf3eUTzEx+2t3l28xMPsHd5adtAEo2ACUbgJINQMkGoGQDULIBKNkAlGwASjYAJa98iLvLbzYzaZiZvOPu8tTd5amZyVN3l6dmJu+4u/xmd5enZiZP3V0aNgAlG4CSDUDJBqBkA1CyASjZAJRsAEo2ACUbgJJXvtDM5BPcXb7NzOSpu8tTd5eGu8s7ZiZP3V1+2t3lHTOTb7IBKNkAlGwASjYAJRuAkg1AyQagZANQsgEo2QCUvMK/yt2Fv2YmP21m8o67yzfZAJRsAEo2ACUbgJINQMkGoGQDULIBKNkAlGwASl6BfzAz+TZ3Fz7HBqBkA1CyASjZAJRsAEo2ACUbgJINQMkGoGQDULIBKHnlC91d+Ovu0nJ3eWpm8tTd5amZybeZmbTcXb7JBqBkA1CyASjZAJRsAEo2ACUbgJINQMkGoGQDUPLKh5iZ8L6ZyTvuLg13l6dmJk/dXd4xM/lpd5eWmclTd5eftgEo2QCUbABKNgAlG4CSDUDJBqBkA1CyASjZAJTM/RGAgg1AyQagZANQsgEo2QCUbABKNgAlG4CSDUDJBqBkA1CyASjZAJRsAEo2ACUbgJINQMkGoGQDULIBKNkAlPwH2/j/GTMU+NkAAAAASUVORK5CYII=';

export const previewProps: TicketConfirmationEmailProps = {
  firstName: 'Bruno',
  eventTitle: "SHUSH presents Kahil El'Zabar & Isaiah Collier",
  eventDate: '2026-12-11',
  eventLocation: 'Secret Location (U+S Jannowitzbrücke)',
  lines: [{ name: 'Regular Ticket', quantity: 1, total: '€25.00' }],
  receipt: {
    ticketNumber: 'TICKET-preview',
    customerName: 'Bruno SJ',
    email: 'bruno@example.com',
    subtotal: '€23.36',
    vat: '€1.64',
    total: '€25.00',
    paymentMethod: 'stripe',
    transactionId: 'pi_preview',
  },
  passes: [
    {
      cid: 'preview',
      holderName: 'Bruno SJ',
      tierName: 'Regular Ticket',
      url: 'https://shush.dance/t/preview-ticket',
      imageSrc: previewQr,
    },
  ],
};

export default function TicketConfirmationPreview() {
  return <TicketConfirmationEmail {...previewProps} />;
}
