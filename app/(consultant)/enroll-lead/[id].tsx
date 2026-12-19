import { useEffect, useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Text, View } from 'react-native';
import { callEnrollLead, callFetchCourse } from '@/api';
import { fetchCourseSeats } from '@/api/waitlist';
import { responseData, workflowError } from '@/api/response';
import { FptButton, FptEmptyState, FptLoading, formatDateVi } from '@/components/common';
import FptErrorBanner from '@/components/common/FptErrorBanner';
import { RoleScreen } from '@/components/common/RoleScreen';
import { ManagerChoice } from '@/features/manager/ManagerChoice';
import type { IClassroom, ICourse } from '@/types/backend';

export default function EnrollLeadScreen() {
    const router = useRouter();
    const { id, name, course, preferredClass } = useLocalSearchParams<{ id: string; name?: string; course?: string; preferredClass?: string }>();
    const [courses, setCourses] = useState<ICourse[]>([]);
    const [courseId, setCourseId] = useState('');
    const [classrooms, setClassrooms] = useState<IClassroom[]>([]);
    const [classId, setClassId] = useState('');
    const [loading, setLoading] = useState(true);
    const [loadingClasses, setLoadingClasses] = useState(false);
    const [error, setError] = useState('');
    const [saving, setSaving] = useState(false);
    const [done, setDone] = useState(false);

    useEffect(() => {
        let active = true;
        void callFetchCourse('current=1&pageSize=1000').then(responseData).then(response => {
            if (!active) return;
            const visible = response.result.filter(item => item._id && item.status?.toUpperCase() !== 'INACTIVE');
            setCourses(visible);
            setCourseId(visible.find(item => item.name.toLowerCase() === course?.toLowerCase())?._id || '');
        }).catch(reason => { if (active) setError(workflowError(reason, 'Không tải được khóa học.')); })
            .finally(() => { if (active) setLoading(false); });
        return () => { active = false; };
    }, [course]);

    useEffect(() => {
        if (!courseId) return;
        let active = true;
        setLoadingClasses(true);
        setError('');
        void fetchCourseSeats(courseId).then(response => {
            if (!active) return;
            setClassrooms(response.filter(row => row.status === 'OPEN'));
            if (response.some(row => row._id === preferredClass && row.status === 'OPEN')) setClassId(preferredClass || '');
        }).catch(reason => { if (active) setError(workflowError(reason, 'Không tải được lớp đang mở.')); })
            .finally(() => { if (active) setLoadingClasses(false); });
        return () => { active = false; };
    }, [courseId, preferredClass]);

    const enroll = async () => {
        if (!classId || saving) return;
        setSaving(true);
        setError('');
        try {
            await callEnrollLead(id, classId);
            setDone(true);
        } catch (reason) {
            setError(workflowError(reason, 'Chưa ghi danh được khách hàng.'));
        } finally {
            setSaving(false);
        }
    };
    return (
        <RoleScreen title="Ghi danh khách hàng" eyebrow="Tư vấn viên" subtitle={name || course}>
            <FptButton title="Quay lại hộp tư vấn" variant="ghost" disabled={saving} onPress={() => router.back()} />
            {error ? <FptErrorBanner message={error} /> : null}
            {done ? <FptEmptyState title="Đã ghi danh vào lớp" description="Học viên có thể mở tài khoản của mình để xem hóa đơn và các bước tiếp theo." icon="checkmark-circle-outline" />
                : loading ? <FptLoading fullScreen={false} /> : (
                <View className="rounded-2xl border border-slate-200 bg-white p-4">
                    <ManagerChoice label="Khóa học" value={courseId} disabled={saving}
                        options={courses.map(item => ({ id: item._id!, title: item.name }))}
                        onSelect={value => {
                            if (value !== courseId) { setClassId(''); setClassrooms([]); setCourseId(value); }
                        }} />
                    <ManagerChoice label="Lớp đang nhận ghi danh" value={classId} disabled={!courseId || loadingClasses || saving}
                        options={classrooms.filter(item => item._id).map(item => ({
                            id: item._id!, title: item.class_name || 'Lớp học',
                            subtitle: [formatDateVi(item.start_date), item.start_time, item.room].filter(Boolean).join(' · '),
                        }))} onSelect={setClassId} />
                    {courseId && !loadingClasses && !classrooms.length && !error ? <Text className="mb-4 text-sm text-slate-600">Khóa học chưa có lớp đang mở.</Text> : null}
                    <Text className="mb-3 text-xs leading-5 text-slate-600">Khách hàng cần có tài khoản với email trên yêu cầu tư vấn. Kế toán chịu trách nhiệm xác nhận học phí.</Text>
                    <FptButton title="Xác nhận ghi danh" loading={saving} disabled={!classId || loadingClasses} onPress={() => void enroll()} />
                </View>
            )}
        </RoleScreen>
    );
}
