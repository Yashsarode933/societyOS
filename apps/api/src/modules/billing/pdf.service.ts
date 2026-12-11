import { Payment, Currency } from '@prisma/client';
import PdfPrinter from 'pdfmake';
import { CURRENCY_SYMBOLS } from '../../utils/currency';

interface InvoiceData {
  id: string;
  amount: number;
  description: string;
  status: string;
  paidAt: Date | null;
  month: number;
  year: number;
  currency?: Currency;
  user: {
    firstName: string | null;
    lastName: string | null;
    email: string;
    flatNumber: string | null;
    block: string | null;
  };
  tenant: {
    id: string;
    name: string;
    slug: string;
    address: string | null;
    city: string | null;
    state: string | null;
    pincode: string | null;
    phone: string | null;
    email: string | null;
    logoUrl: string | null;
    currency?: Currency | null;
  } | null;
}

// PDF document definition using pdfmake
const createInvoiceDocument = (data: InvoiceData) => {
  const { id, amount, description, status, paidAt, month, year, user, tenant, currency = 'INR' } = data;
  const tenantName = tenant?.name || 'SocietyOS';
  const tenantAddress = tenant?.address || '';
  const tenantCity = tenant?.city || '';
  const tenantPincode = tenant?.pincode || '';
  const currencySymbol = CURRENCY_SYMBOLS[currency] || currency;

  return {
    pageSize: 'A4',
    pageMargins: [40, 60, 40, 60],
    content: [
      {
        columns: [
          {
            text: tenantName,
            fontSize: 24,
            bold: true,
            color: '#4F46E5',
          },
          {
            text: 'INVOICE',
            fontSize: 28,
            bold: true,
            alignment: 'right',
            color: '#1F2937',
          },
        ],
      },
      {
        text: 'Payment Receipt',
        fontSize: 16,
        margin: [0, 30, 0, 0],
      },
      {
        canvas: [{ type: 'line', x1: 0, y1: 5, x2: 515, y2: 5, lineWidth: 1, lineColor: '#E5E7EB' }],
        margin: [0, 10, 0, 20],
      },
      {
        columns: [
          {
            text: [
              { text: 'Billed To:\n', bold: true, fontSize: 12 },
              `${user.firstName || ''} ${user.lastName || ''}\n`,
              `${user.flatNumber ? `Flat: ${user.flatNumber}\n` : ''}`,
              `${user.block ? `Block: ${user.block}\n` : ''}`,
              `${user.email}`,
            ],
            fontSize: 11,
          },
          {
            text: [
              { text: 'Transaction Details:\n', bold: true, fontSize: 12 },
              `Date: ${paidAt?.toLocaleDateString('en-IN') || new Date().toLocaleDateString('en-IN')}\n`,
              `Reference: ${id}\n`,
              `Month: ${month}/${year || ''}\n`,
              `Status: ${status}`,
            ],
            fontSize: 11,
            alignment: 'right',
          },
        ],
      },
      {
        text: '',
        margin: [0, 30, 0, 0],
      },
      {
        table: {
          widths: ['*', 'auto'],
          headerRows: 1,
          body: [
            [
              { text: 'Description', fillColor: '#F3F4F6', bold: true, padding: 8 },
              { text: 'Amount', fillColor: '#F3F4F6', bold: true, padding: 8, alignment: 'right' },
            ],
            [
              { text: description || 'Maintenance Fee', padding: 8 },
              { text: `${currencySymbol} ${amount}`, padding: 8, alignment: 'right' },
            ],
            [
              { text: 'Total', fillColor: '#F3F4F6', bold: true, padding: 8 },
              { text: `${currencySymbol} ${amount}`, fillColor: '#F3F4F6', bold: true, padding: 8, alignment: 'right' },
            ],
          ],
          layout: {
            hLineWidth: () => 1,
            vLineWidth: () => 0,
            hLineColor: () => '#E5E7EB',
          },
        },
      },
      {
        text: '',
        margin: [0, 40, 0, 0],
      },
      {
        columns: [
          {
            text: [
              { text: 'Thank you for your payment!\n\n', bold: true, fontSize: 12 },
              'This receipt was generated automatically by SocietyOS.\n',
              'For any queries, please contact your society administrator.',
            ],
            fontSize: 10,
            color: '#6B7280',
          },
          {
            text: `${currencySymbol} ${amount}`,
            fontSize: 20,
            bold: true,
            color: '#4F46E5',
            alignment: 'right',
          },
        ],
      },
      {
        canvas: [{ type: 'line', x1: 0, y1: 5, x2: 515, y2: 5, lineWidth: 1, lineColor: '#E5E7EB' }],
        margin: [0, 30, 0, 0],
      },
      {
        text: `${tenantName}${tenantAddress ? ` | ${tenantAddress}` : ''}${tenantCity ? `, ${tenantCity}` : ''}${tenantPincode ? ` - ${tenantPincode}` : ''}`,
        fontSize: 9,
        color: '#9CA3AF',
        alignment: 'center',
        margin: [0, 10, 0, 0],
      },
    ],
    styles: {
      header: {
        fontSize: 18,
        bold: true,
        color: '#4F46E5',
      },
    },
  };
};

// Fonts configuration for pdfmake
const fonts = {
  Roboto: {
    normal: 'node_modules/pdfmake/build/fonts/Roboto.ttf',
    bold: 'node_modules/pdfmake/build/fonts/Roboto-Bold.ttf',
    italics: 'node_modules/pdfmake/build/fonts/Roboto-Italic.ttf',
    bolditalics: 'node_modules/pdfmake/build/fonts/Roboto-BoldItalic.ttf',
  },
};

let printer: PdfPrinter | null = null;

const getPrinter = () => {
  if (!printer) {
    try {
      printer = new PdfPrinter(fonts);
    } catch {
      // Silently fail in dev/testing if fonts aren't available
      printer = null;
    }
  }
  return printer;
};

export const generatePaymentReceiptPDF = async (data: InvoiceData): Promise<Buffer | null> => {
  const pdfPrinter = getPrinter();
  if (!pdfPrinter) return null;

  const docDefinition = createInvoiceDocument(data);

  return new Promise((resolve) => {
    const chunks: Buffer[] = [];

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const pdfDoc = pdfPrinter.createPdfKitDocument(docDefinition as any);

    pdfDoc.on('data', (chunk: Buffer) => chunks.push(chunk));
    pdfDoc.on('end', () => resolve(Buffer.concat(chunks)));
    pdfDoc.on('error', () => resolve(null));

    pdfDoc.end();
  });
};

export const generateInvoicePDF = async (data: InvoiceData): Promise<Buffer | null> => {
  // Alias for generatePaymentReceiptPDF for semantic clarity
  return generatePaymentReceiptPDF(data);
};
