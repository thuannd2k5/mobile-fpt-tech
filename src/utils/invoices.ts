/** Status values returned by NestJS and retained legacy records. */
export const isInvoicePayable = (status?: string): boolean =>
    ['UNPAID', 'PENDING', 'WAITING_PAYMENT', 'PARTIAL'].includes((status || '').trim().toUpperCase());

type InvoiceBalance = {
    amount?: number;
    final_amount?: number;
    paid_amount?: number;
    status?: string;
};

export type InvoiceDueDetails = InvoiceBalance & {
    due_date?: string;
    createdAt?: string;
};

export const invoiceTotalAmount = (invoice: InvoiceBalance): number =>
    Number(invoice.final_amount ?? invoice.amount ?? 0);

export const invoicePaidAmount = (invoice: InvoiceBalance): number => {
    if (invoice.paid_amount !== undefined) return Number(invoice.paid_amount);
    return invoice.status?.toUpperCase() === 'PAID'
        ? invoiceTotalAmount(invoice)
        : 0;
};

export const invoiceOutstandingAmount = (invoice: InvoiceBalance): number =>
    Math.max(invoiceTotalAmount(invoice) - invoicePaidAmount(invoice), 0);

const localDateKey = (date: Date) =>
    `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

const parseLocalDate = (value: string) => {
    const dateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
    const date = dateOnly
        ? new Date(Number(dateOnly[1]), Number(dateOnly[2]) - 1, Number(dateOnly[3]))
        : new Date(value);
    return Number.isFinite(date.getTime()) ? date : undefined;
};

export const invoiceDueDateIso = (invoice: Pick<InvoiceDueDetails, 'due_date' | 'createdAt'>, now = new Date()) => {
    const dueDate = (invoice.due_date && parseLocalDate(invoice.due_date)) ||
        (invoice.createdAt && parseLocalDate(invoice.createdAt));
    if (!dueDate) return '';
    if (!invoice.due_date || !parseLocalDate(invoice.due_date)) {
        dueDate.setDate(dueDate.getDate() + 7);
    }
    return localDateKey(dueDate);
};

export const invoiceIsOverdue = (invoice: InvoiceDueDetails, now = new Date()) => {
    if (invoiceOutstandingAmount(invoice) <= 0) return false;
    const status = invoice.status?.toUpperCase();
    const dueDate = invoiceDueDateIso(invoice, now);
    return status !== 'PAID' && status !== 'CANCELLED' &&
        !!dueDate && dueDate < localDateKey(now);
};

export const invoiceDaysOverdue = (invoice: InvoiceDueDetails, now = new Date()) => {
    if (!invoiceIsOverdue(invoice, now)) return 0;
    const due = Date.parse(`${invoiceDueDateIso(invoice, now)}T00:00:00Z`);
    const today = Date.parse(`${localDateKey(now)}T00:00:00Z`);
    return Math.floor((today - due) / 86_400_000);
};

export const invoiceDueLabel = (invoice: InvoiceDueDetails, now = new Date()) => {
    const dueDate = invoiceDueDateIso(invoice, now);
    if (!dueDate) return 'Chưa thiết lập hạn nộp';
    const [year, month, day] = dueDate.split('-');
    return invoiceIsOverdue(invoice, now)
        ? `Quá hạn ${invoiceDaysOverdue(invoice, now)} ngày • Hạn ${day}/${month}/${year}`
        : `Hạn nộp ${day}/${month}/${year}`;
};
