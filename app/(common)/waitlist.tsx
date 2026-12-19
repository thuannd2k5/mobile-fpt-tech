import { useCallback, useState } from 'react';
import { Text } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import dayjs from 'dayjs';
import { callFetchAccount } from '@/api';
import { responseData, workflowError } from '@/api/response';
import { acceptSeatOffer, fetchMyWaitlist, fetchWaitlistOverview, leaveWaitlist, WaitlistEntry, WaitlistSummary } from '@/api/waitlist';
import { FptButton, FptCard, FptEmptyState, FptLoading } from '@/components/common';
import FptErrorBanner from '@/components/common/FptErrorBanner';
import { RoleScreen } from '@/components/common/RoleScreen';
import { useAppDispatch, useAppSelector } from '@/redux/hooks';
import { setUserLoginInfo } from '@/redux/slice/accountSlice';
import { canRegisterForCourse, getPortalRole, isBackofficeRole } from '@/types/portal';
import { confirmAction } from '@/utils/confirmAction';

const labels: Record<WaitlistEntry['status'], string> = {
    WAITING: 'Đang chờ', OFFERED: 'Có chỗ giữ cho bạn', ACCEPTED: 'Đã ghi danh',
    EXPIRED: 'Đã hết hạn', CANCELLED: 'Đã rời danh sách',
};

export default function WaitlistScreen() {
    const router = useRouter();
    const dispatch = useAppDispatch();
    const role = useAppSelector((state) => state.account.user.role.name);
    const learner = canRegisterForCourse(role);
    const staff = ['MANAGER', 'CONSULTANT'].includes(getPortalRole(role)) || isBackofficeRole(role);
    const [entries, setEntries] = useState<WaitlistEntry[]>([]);
    const [overview, setOverview] = useState<WaitlistSummary[]>([]);
    const [loading, setLoading] = useState(true);
    const [busy, setBusy] = useState('');
    const [error, setError] = useState('');
    const [accepted, setAccepted] = useState(false);
    const [checkedAt, setCheckedAt] = useState(0);

    const load = useCallback(async () => {
        setError('');
        setLoading(true);
        try {
            if (learner) setEntries(await fetchMyWaitlist());
            if (staff) setOverview(await fetchWaitlistOverview());
            setCheckedAt(Date.now());
        } catch (err) { setError(workflowError(err, 'Không thể tải danh sách chờ.')); }
        finally { setLoading(false); }
    }, [learner, staff]);
    useFocusEffect(useCallback(() => { void load(); }, [load]));

    const showInvoices = async () => {
        if (getPortalRole(role) === 'NORMAL_USER') {
            const account = responseData(await callFetchAccount());
            dispatch(setUserLoginInfo(account.user));
        }
        router.replace('/(student)/(tabs)/invoices');
    };

    async function act(id: string, accept: boolean) {
        if (busy) return;
        setBusy(id);
        setError('');
        try {
            if (accept) {
                await acceptSeatOffer(id);
                setAccepted(true);
                await showInvoices();
            } else {
                await leaveWaitlist(id);
                await load();
            }
        } catch (err) {
            setError(workflowError(err, 'Không thể cập nhật. Vui lòng tải lại trạng thái.'));
        } finally { setBusy(''); }
    }

    return <RoleScreen title="Danh sách chờ" eyebrow={staff ? 'Tuyển sinh' : 'Ghi danh'}
        refreshing={loading} onRefresh={() => { if (!busy) void load(); }}>
        <FptButton title="Quay lại" variant="ghost" className="mb-3" onPress={() => router.back()} disabled={!!busy} />
        {error ? <FptErrorBanner message={error} onRetry={load} /> : null}
        {accepted ? <FptButton title="Đã ghi danh · Xem học phí" className="mb-4"
            onPress={() => void showInvoices().catch((err) => setError(workflowError(err, 'Không thể mở học phí.')))} /> : null}
        {loading ? <FptLoading fullScreen={false} /> : !staff && !learner ? <FptEmptyState title="Tài khoản chưa có quyền xem" /> :
            staff ? <>
                {overview.map((row) => <FptCard key={row._id} className="mb-3">
                    <Text className="font-bold text-slate-900">{row.class_name}</Text>
                    <Text className="mt-1 text-sm text-slate-600">{row.waiting} đang chờ · {row.offered} chỗ đang giữ</Text>
                </FptCard>)}
                {!overview.length && !error ? <FptEmptyState title="Chưa có lớp nào đang giữ chỗ" /> : null}
            </> : <>
                {entries.map((row) => {
                    const status = row.status === 'OFFERED' && row.expires_at && Date.parse(row.expires_at) <= checkedAt ? 'EXPIRED' : row.status;
                    return <FptCard key={row._id} className="mb-3">
                        <Text className="font-bold text-slate-900">{row.class_id?.class_name || 'Lớp học'}</Text>
                        <Text className="my-2 text-sm font-semibold text-slate-700">{labels[status]}</Text>
                        {status === 'OFFERED' && row.expires_at ? <>
                            <Text className="mb-3 text-sm text-slate-600">Xác nhận trước {dayjs(row.expires_at).format('HH:mm DD/MM/YYYY')}</Text>
                            <FptButton title="Xác nhận ghi danh" disabled={!!busy || accepted} onPress={() => confirmAction(
                                'Xác nhận ghi danh', 'Sau khi xác nhận, bạn sẽ thấy hóa đơn học phí trong tài khoản.',
                                'Xác nhận', () => void act(row._id, true), false,
                            )} />
                        </> : null}
                        {['WAITING', 'OFFERED'].includes(status) ? <FptButton title="Rời danh sách chờ" variant="ghost" className="mt-2"
                            disabled={!!busy || accepted} onPress={() => confirmAction(
                                'Rời danh sách chờ', 'Lượt đăng ký và chỗ đang giữ sẽ được trả lại.',
                                'Rời danh sách', () => void act(row._id, false),
                            )} /> : null}
                    </FptCard>;
                })}
                {!entries.length && !error ? <FptEmptyState title="Bạn chưa tham gia danh sách chờ" /> : null}
            </>}
    </RoleScreen>;
}
