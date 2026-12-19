import { useCallback, useEffect, useState } from 'react';
import { Text } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { callFetchMyEnrollments } from '@/api';
import {
    cancelClassTransfer, ClassTransfer, fetchClassTransfers, fetchTransferOptions, requestClassTransfer, reviewClassTransfer,
} from '@/api/classTransfers';
import { responseData, workflowError } from '@/api/response';
import type { CourseSeat } from '@/api/waitlist';
import { FptButton, FptCard, FptEmptyState, FptInput, FptLoading, formatWeekdaysLabel } from '@/components/common';
import FptErrorBanner from '@/components/common/FptErrorBanner';
import { RoleScreen, RoleSection } from '@/components/common/RoleScreen';
import { ManagerChoice } from '@/features/manager/ManagerChoice';
import { useAppSelector } from '@/redux/hooks';
import type { IPortalEnrollment } from '@/types/backend';
import { getPortalRole, isBackofficeRole } from '@/types/portal';
import { confirmAction } from '@/utils/confirmAction';
import { canUse } from '@/utils/permissions';

const labels: Record<ClassTransfer['status'], string> = {
    PENDING: 'Chờ quản lý duyệt', FINANCE_REVIEW: 'Chờ kế toán duyệt học phí',
    APPROVED: 'Đã chuyển lớp', REJECTED: 'Bị từ chối', CANCELLED: 'Đã hủy',
};
const money = (value: number) => `${value.toLocaleString('vi-VN')} ₫`;

export default function ClassTransfersScreen() {
    const router = useRouter();
    const user = useAppSelector((state) => state.account.user);
    const role = getPortalRole(user.role.name);
    const student = role === 'STUDENT';
    const manager = role === 'MANAGER' || isBackofficeRole(user.role.name);
    const finance = role === 'ACCOUNTANT' && canUse(user.permissions, 'PATCH', '/api/v1/invoices/:id');
    const [requests, setRequests] = useState<ClassTransfer[]>([]);
    const [enrollments, setEnrollments] = useState<IPortalEnrollment[]>([]);
    const [options, setOptions] = useState<CourseSeat[]>([]);
    const [enrollmentId, setEnrollmentId] = useState('');
    const [targetId, setTargetId] = useState('');
    const [reason, setReason] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(true);
    const [busy, setBusy] = useState(false);
    const [loadingOptions, setLoadingOptions] = useState(false);

    const load = useCallback(async () => {
        setLoading(true);
        setError('');
        try {
            if (!student && !manager && !finance) return;
            const [rows, own] = await Promise.all([
                fetchClassTransfers(), student ? callFetchMyEnrollments().then(responseData) : Promise.resolve([]),
            ]);
            setRequests(rows);
            setEnrollments(own.filter(item => item._id && !['CANCELLED', 'COMPLETED'].includes(item.status || '')));
        } catch (err) { setError(workflowError(err, 'Không thể tải yêu cầu chuyển lớp.')); }
        finally { setLoading(false); }
    }, [finance, manager, student]);
    useFocusEffect(useCallback(() => { void load(); }, [load]));

    useEffect(() => {
        if (!enrollmentId) return;
        let active = true;
        setLoadingOptions(true);
        void fetchTransferOptions(enrollmentId).then((rows) => { if (active) setOptions(rows); })
            .catch((err) => { if (active) setError(workflowError(err, 'Không thể tải lớp còn chỗ.')); })
            .finally(() => { if (active) setLoadingOptions(false); });
        return () => { active = false; };
    }, [enrollmentId]);

    async function change(action: () => Promise<unknown>) {
        if (busy) return;
        setBusy(true);
        setError('');
        try { await action(); await load(); }
        catch (err) { setError(workflowError(err, 'Không thể cập nhật yêu cầu.')); }
        finally { setBusy(false); }
    }

    return <RoleScreen title="Chuyển lớp" eyebrow={student ? 'Học viên' : finance ? 'Kế toán' : 'Quản lý đào tạo'}
        refreshing={loading} onRefresh={() => { if (!busy) void load(); }}>
        <FptButton title="Quay lại" variant="ghost" className="mb-3" onPress={() => router.back()} disabled={busy} />
        {error ? <FptErrorBanner message={error} onRetry={load} /> : null}
        {loading ? <FptLoading fullScreen={false} /> : !student && !manager && !finance ? <FptEmptyState title="Tài khoản chưa có quyền xem" /> : <>
            {student ? <RoleSection title="Gửi yêu cầu chuyển lớp">
                <FptCard>
                    <ManagerChoice label="Lớp đang học" value={enrollmentId} disabled={busy} options={enrollments.map(row => ({
                        id: row._id!, title: row.class_id?.class_name || 'Lớp học', subtitle: row.class_id?.course_id?.name,
                    }))}
                    onSelect={(id) => {
                        if (id === enrollmentId) return;
                        setTargetId(''); setOptions([]); setEnrollmentId(id); setError('');
                    }} />
                    <ManagerChoice label="Lớp muốn chuyển đến" value={targetId} disabled={!enrollmentId || loadingOptions || busy}
                        options={options.flatMap(row => row._id ? [{
                            id: row._id, title: row.class_name || 'Lớp học',
                            subtitle: `${formatWeekdaysLabel(row.days_of_week)} · ${row.start_time}–${row.end_time}`,
                        }] : [])} onSelect={setTargetId} />
                    {enrollmentId && !loadingOptions && !options.length ? <Text className="mb-3 text-sm text-slate-600">Chưa có lớp khác còn chỗ trong khóa học này.</Text> : null}
                    <FptInput label="Lý do chuyển lớp" value={reason} onChangeText={setReason} maxLength={500} multiline editable={!busy} />
                    <FptButton title="Gửi yêu cầu" loading={busy} disabled={!targetId || !reason.trim() || loadingOptions}
                        onPress={() => void change(async () => {
                            await requestClassTransfer({ enrollment_id: enrollmentId, to_class: targetId, reason: reason.trim() });
                            setReason(''); setEnrollmentId(''); setTargetId(''); setOptions([]);
                        })} />
                </FptCard>
            </RoleSection> : null}
            <RoleSection title={student ? 'Yêu cầu của tôi' : 'Các yêu cầu chuyển lớp'}>
                {requests.map(row => {
                    const canReview = (manager && row.status === 'PENDING') || (finance && row.status === 'FINANCE_REVIEW');
                    return <FptCard key={row._id} className="mb-3">
                        {row.student_id?.name && !student ? <Text className="text-xs font-semibold text-slate-500">{row.student_id.name}</Text> : null}
                        <Text className="font-bold text-slate-900">{row.from_class?.class_name || 'Lớp cũ'} → {row.to_class?.class_name || 'Lớp mới'}</Text>
                        <Text className="mt-1 text-sm font-semibold text-slate-700">{labels[row.status]}</Text>
                        <Text className="my-2 text-sm text-slate-600">{row.reason}</Text>
                        {row.old_fee !== undefined && row.new_fee !== undefined ? <Text className="mb-3 text-sm text-slate-600">Học phí {money(row.old_fee)} → {money(row.new_fee)} · Đã thu {money(row.paid ?? 0)}</Text> : null}
                        {row.status === 'APPROVED' && row.new_fee !== undefined && (row.paid ?? 0) > row.new_fee ?
                            <Text className="mb-3 text-sm text-slate-700">Chênh lệch đã thu {money((row.paid ?? 0) - row.new_fee)}. Khoản hoàn được xử lý tại mục Hóa đơn.</Text> : null}
                        {row.review_note ? <Text className="mb-3 text-sm text-slate-600">{row.review_note}</Text> : null}
                        {canReview ? <>
                            <FptButton title={finance ? 'Xác nhận học phí và chuyển lớp' : 'Duyệt chuyển lớp'} disabled={busy}
                                onPress={() => confirmAction('Duyệt yêu cầu', 'Backend sẽ kiểm tra lại lịch, sĩ số và hóa đơn.', 'Duyệt',
                                    () => void change(() => reviewClassTransfer(row._id, finance ? 'finance' : 'manager', 'approve')), false)} />
                            <FptButton title="Từ chối" variant="outline" className="mt-2" disabled={busy}
                                onPress={() => confirmAction('Từ chối yêu cầu', row.reason, 'Từ chối',
                                    () => void change(() => reviewClassTransfer(row._id, finance ? 'finance' : 'manager', 'reject')))} />
                        </> : null}
                        {student && ['PENDING', 'FINANCE_REVIEW'].includes(row.status) ? <FptButton title="Hủy yêu cầu" variant="ghost" disabled={busy}
                            onPress={() => confirmAction('Hủy yêu cầu chuyển lớp', 'Bạn sẽ tiếp tục ở lớp hiện tại.', 'Hủy yêu cầu',
                                () => void change(() => cancelClassTransfer(row._id)))} /> : null}
                    </FptCard>;
                })}
                {!requests.length && !error ? <FptEmptyState title="Chưa có yêu cầu chuyển lớp" /> : null}
            </RoleSection>
        </>}
    </RoleScreen>;
}
