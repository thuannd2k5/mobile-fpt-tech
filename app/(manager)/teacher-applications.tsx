import { useCallback, useState } from 'react';
import { Text, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { fetchPendingTeachers, ManagerTeacher, managerErrorMessage, reviewManagerTeacher } from '@/api/manager';
import { FptButton, FptCard, FptEmptyState, FptLoading } from '@/components/common';
import FptErrorBanner from '@/components/common/FptErrorBanner';
import { RoleScreen } from '@/components/common/RoleScreen';
import { confirmAction } from '@/utils/confirmAction';

export default function TeacherApplicationsScreen() {
    const router = useRouter();
    const [page, setPage] = useState(1);
    const [data, setData] = useState<Awaited<ReturnType<typeof fetchPendingTeachers>>>();
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState('');
    const [error, setError] = useState('');
    const [notice, setNotice] = useState('');

    const load = useCallback(async () => {
        setLoading(true);
        setError('');
        try {
            const next = await fetchPendingTeachers(page);
            if (page > 1 && next.result.length === 0) {
                setPage(Math.max(1, next.meta.pages));
            } else setData(next);
        } catch (err) { setError(managerErrorMessage(err)); }
        finally { setLoading(false); }
    }, [page]);
    useFocusEffect(useCallback(() => { void load(); }, [load]));

    function confirm(teacher: ManagerTeacher, decision: 'approve' | 'reject') {
        const label = decision === 'approve' ? 'Duyệt hồ sơ' : 'Từ chối hồ sơ';
        confirmAction(label, teacher.name, label, async () => {
            setSaving(teacher._id);
            setError('');
            setNotice('');
            try {
                await reviewManagerTeacher(teacher._id, decision);
                setNotice(decision === 'approve' ? 'Đã duyệt hồ sơ giảng viên.' : 'Đã từ chối hồ sơ giảng viên.');
                await load();
            } catch (err) { setError(managerErrorMessage(err)); }
            finally { setSaving(''); }
        }, decision === 'reject');
    }

    return <RoleScreen eyebrow="Quản lý đào tạo" title="Hồ sơ giảng viên chờ duyệt">
        <FptButton title="Quay lại" variant="ghost" className="mb-4" onPress={() => router.back()} />
        {notice ? <Text accessibilityRole="alert" className="mb-4 rounded-xl bg-green-50 p-3 text-sm text-green-800">{notice}</Text> : null}
        {error ? <FptErrorBanner message={error} onRetry={load} /> : null}
        {loading ? <FptLoading /> : <>
            {data?.result.map((teacher) => <FptCard key={teacher._id} className="mb-3">
                <Text className="text-base font-semibold text-slate-900">{teacher.full_name || teacher.name}</Text>
                <Text className="mt-1 text-sm text-slate-600">{[teacher.email, teacher.phone].filter(Boolean).join(' · ')}</Text>
                <Text className="mt-2 text-sm text-slate-700">Chuyên môn · {teacher.subject || 'Chưa cập nhật'}</Text>
                <Text className="mb-3 mt-1 text-sm text-slate-700">Kinh nghiệm · {teacher.experience_years == null ? 'Chưa cập nhật' : `${teacher.experience_years} năm`}</Text>
                <FptButton title="Duyệt hồ sơ" disabled={!!saving} onPress={() => confirm(teacher, 'approve')} />
                <FptButton title="Từ chối hồ sơ" variant="outline" className="mt-2" disabled={!!saving} onPress={() => confirm(teacher, 'reject')} />
            </FptCard>)}
            {!error && !data?.result.length ? <FptEmptyState title="Không có hồ sơ chờ duyệt" /> : null}
            {(data?.meta.pages ?? 0) > 1 ? <View className="flex-row items-center justify-between">
                <FptButton title="Trước" size="sm" variant="outline" disabled={page <= 1 || !!saving} onPress={() => setPage(page - 1)} />
                <Text className="text-xs text-slate-600">Trang {page}/{data?.meta.pages}</Text>
                <FptButton title="Sau" size="sm" variant="outline" disabled={page >= (data?.meta.pages ?? 0) || !!saving} onPress={() => setPage(page + 1)} />
            </View> : null}
        </>}
    </RoleScreen>;
}
