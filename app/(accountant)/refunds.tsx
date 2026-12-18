import { useCallback, useState } from 'react';
import { Text } from 'react-native';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import {
    AccountantInvoice, accountingError, fetchAccountantInvoices, fetchAccountantRefunds,
    invoicePaid, money, recordRefund, Refund, RefundPayload, shortId,
} from '@/api/accountant';
import { FptButton, FptEmptyState, FptInput, FptLoading, FptSegmentedControl } from '@/components/common';
import FptErrorBanner from '@/components/common/FptErrorBanner';
import { RoleScreen, RoleSection } from '@/components/common/RoleScreen';
import { RefundCard } from '@/features/finance/RefundCard';
import { useAppSelector } from '@/redux/hooks';
import { canUse } from '@/utils/permissions';
import { confirmAction } from '@/utils/confirmAction';

export default function RefundsScreen() {
    const router = useRouter();
    const { invoiceId } = useLocalSearchParams<{ invoiceId?: string }>();
    const permissions = useAppSelector((state) => state.account.user.permissions);
    const read = canUse(permissions, 'GET', '/api/v1/payments');
    const write = canUse(permissions, 'PATCH', '/api/v1/payments/:id') &&
        canUse(permissions, 'GET', '/api/v1/invoices');
    const [invoice, setInvoice] = useState<AccountantInvoice>();
    const [rows, setRows] = useState<Refund[]>([]);
    const [amount, setAmount] = useState('');
    const [reference, setReference] = useState('');
    const [reason, setReason] = useState('');
    const [method, setMethod] = useState<RefundPayload['method']>('BANK_TRANSFER');
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const [formError, setFormError] = useState('');
    const [notice, setNotice] = useState('');

    const load = useCallback(async () => {
        setLoading(true);
        setError('');
        try {
            const [invoices, refunds] = await Promise.all([
                invoiceId && write ? fetchAccountantInvoices() : Promise.resolve([]),
                read ? fetchAccountantRefunds() : Promise.resolve([]),
            ]);
            setInvoice(invoices.find((item) => item._id === invoiceId));
            setRows(refunds);
        } catch (err) { setError(accountingError(err)); }
        finally { setLoading(false); }
    }, [invoiceId, read, write]);
    useFocusEffect(useCallback(() => { void load(); }, [load]));

    const paid = invoice ? invoicePaid(invoice) : 0;
    const canRecord = !!invoice?._id && paid > 0 && ['PAID', 'PARTIAL'].includes(invoice.status?.toUpperCase() || '');
    function submit() {
        if (!invoiceId || !canRecord || saving) return;
        const value = Number(amount.replace(',', '.'));
        setFormError('');
        if (!/^\d+([.,]\d{1,2})?$/.test(amount.trim()) || value <= 0 || value > paid || !reference.trim() || !reason.trim()) {
            setFormError('Nhập số tiền hợp lệ trong số dư đã thu, mã chứng từ và lý do hoàn tiền.');
            return;
        }
        confirmAction('Ghi nhận khoản đã hoàn', `Hóa đơn #${shortId(invoiceId)} · ${money(value)}`, 'Ghi nhận', async () => {
            setSaving(true);
            setNotice('');
            try {
                await recordRefund({ invoice_id: invoiceId, amount: value, method, reference: reference.trim(), reason: reason.trim() });
                setNotice('Đã ghi nhận khoản hoàn và cập nhật số dư hóa đơn.');
                setAmount('');
                setReference('');
                setReason('');
                await load();
            } catch (err) { setFormError(accountingError(err)); }
            finally { setSaving(false); }
        }, false);
    }

    return <RoleScreen eyebrow="Kế toán" title="Hoàn tiền" subtitle={invoiceId ? `Hóa đơn #${shortId(invoiceId)}` : undefined}>
        <FptButton title="Quay lại" variant="ghost" className="mb-4" disabled={saving} onPress={() => router.back()} />
        {notice ? <Text accessibilityRole="alert" className="mb-4 rounded-xl bg-green-50 p-3 text-sm text-green-800">{notice}</Text> : null}
        {error ? <FptErrorBanner message={error} onRetry={load} /> : null}
        {loading ? <FptLoading /> : error ? null : <>
            {invoiceId && write ? <RoleSection title="Ghi nhận hoàn tiền">
                {canRecord ? <>
                    <Text className="mb-3 text-sm text-slate-700">Số dư đã thu {money(paid)}. Chỉ lưu giao dịch sau khi đã hoàn tiền cho học viên.</Text>
                    <FptInput label="Số tiền đã hoàn" keyboardType="decimal-pad" value={amount} onChangeText={setAmount} editable={!saving} />
                    <FptSegmentedControl value={method} onChange={setMethod} options={[
                        { value: 'BANK_TRANSFER', label: 'Chuyển khoản' }, { value: 'CASH', label: 'Tiền mặt' },
                    ]} />
                    <FptInput label="Mã chứng từ" value={reference} onChangeText={setReference} maxLength={100} editable={!saving} />
                    <FptInput label="Lý do" value={reason} onChangeText={setReason} maxLength={500} multiline editable={!saving} />
                    {formError ? <FptErrorBanner message={formError} /> : null}
                    <FptButton title="Ghi nhận khoản đã hoàn" loading={saving} onPress={submit} />
                </> : <Text className="text-sm text-slate-600">Hóa đơn này hiện không có số dư đủ điều kiện hoàn.</Text>}
            </RoleSection> : null}
            {read ? <RoleSection title="Các khoản đã hoàn">
                {rows.filter((row) => !invoiceId || row.invoice_id === invoiceId).map((row) => <RefundCard key={row._id} refund={row} />)}
                {!rows.some((row) => !invoiceId || row.invoice_id === invoiceId) ? <FptEmptyState title="Chưa có khoản hoàn tiền" /> : null}
            </RoleSection> : null}
            {!read && (!invoiceId || !write) ? <FptEmptyState title="Chưa có quyền xem hoàn tiền" /> : null}
        </>}
    </RoleScreen>;
}
