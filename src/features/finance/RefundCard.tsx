import { Text } from 'react-native';
import { FptCard } from '@/components/common';
import { accountingDate, methodLabel, money, Refund, shortId } from '@/api/accountant';

export function RefundCard({ refund }: { refund: Refund }) {
    return <FptCard className="mb-3">
        <Text className="font-bold text-slate-900">{money(refund.amount)} · {methodLabel(refund.method)}</Text>
        <Text className="mt-1 text-sm text-slate-700">{refund.reason}</Text>
        <Text selectable className="mt-2 text-xs text-slate-500">Chứng từ {refund.reference} · Hóa đơn #{shortId(refund.invoice_id)}</Text>
        <Text className="mt-1 text-xs text-slate-500">Ghi nhận {accountingDate(refund.createdAt)}</Text>
    </FptCard>;
}
