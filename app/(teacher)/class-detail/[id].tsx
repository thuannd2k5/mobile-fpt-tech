import { useCallback, useEffect, useState } from 'react';
import { Alert, Linking, Pressable, ScrollView, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { callFetchClassroomById, callFetchMyStudents } from '@/api';
import type { IClassroom, IPortalEnrollment } from '@/types/backend';
import { FptBadge, FptButton, FptEmptyState, FptHeader, FptLoading } from '@/components/common';
import FptErrorBanner from '@/components/common/FptErrorBanner';
import ClassAcademicPanel from '@/features/academic/ClassAcademicPanel';
import { ClassOverview } from '@/features/academic/ClassOverview';

export default function TeacherClassDetailScreen() {
    const { id, date } = useLocalSearchParams<{ id: string; date?: string }>();
    const router = useRouter();
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(true);
    const [classroom, setClassroom] = useState<IClassroom | null>(null);
    const [students, setStudents] = useState<IPortalEnrollment[]>([]);
    const load = useCallback(async () => {
        setError('');
        setLoading(true);
        try {
            if (!id) return;
            const [classRes, studentsRes] = await Promise.allSettled([callFetchClassroomById(id), callFetchMyStudents()]);
            if (classRes.status === 'fulfilled') setClassroom(classRes.value.data?._id ? classRes.value.data : null);
            else setClassroom(null);
            if (studentsRes.status === 'fulfilled' && Array.isArray(studentsRes.value.data)) {
                setStudents(studentsRes.value.data.filter(item => item.class_id?._id === id));
            } else {
                setStudents([]);
            }
            if (classRes.status === 'rejected' || studentsRes.status === 'rejected') setError('Không tải được đầy đủ thông tin lớp và học viên.');
        } finally {
            setLoading(false);
        }
    }, [id]);
    useEffect(() => { void load(); }, [load]);

    return (
        <View className="flex-1 bg-fpt-grayBg">
            <FptHeader safeArea title="Lớp giảng dạy" showBack />
            <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 32 }}>
                <View className="w-full max-w-[640px] self-center">
                    {error ? <FptErrorBanner message={error} onRetry={() => void load()} /> : null}
                    {loading ? <FptLoading fullScreen={false} message="Đang tải lớp học…" /> : classroom ? <>
                        <ClassOverview classroom={classroom} studentCount={students.length} />
                        <FptButton title="Học viên cần hỗ trợ" variant="outline" className="mb-3"
                            onPress={() => router.push({ pathname: '/(teacher)/learner-support/[id]', params: { id } })} />
                        <FptButton title="Bài kiểm tra của lớp" variant="outline" className="mb-3"
                            onPress={() => router.push({ pathname: '/(common)/class-quizzes/[id]', params: { id } })} />
                        <FptButton title="Minh chứng năng lực" variant="outline" className="mb-3"
                            onPress={() => router.push({ pathname: '/(teacher)/skills/[id]', params: { id } })} />
                        <ClassAcademicPanel key={id + (date || '')} id={id} mode="teacher" selectedDate={date} learners={students}
                            firstDate={classroom.start_date} lastDate={classroom.end_date} roster={<Roster students={students} />} />
                    </> : !error ? <FptEmptyState title="Không tìm thấy lớp học" icon="school-outline" /> : null}
                </View>
            </ScrollView>
        </View>
    );
}

function Roster({ students }: { students: IPortalEnrollment[] }) {
    if (!students.length) return <FptEmptyState title="Chưa có học viên trong lớp" icon="people-outline" />;
    return (
        <View>
            {students.map(item => {
                const name = item.student_id?.name || 'Học viên';
                const phone = item.student_id?.phone;
                const email = item.student_id?.email;
                return (
                    <View key={item._id} className="mb-2.5 rounded-2xl border border-slate-200 bg-white p-3">
                        <View className="flex-row items-start gap-2">
                            <View className="h-10 w-10 items-center justify-center rounded-full bg-blue-50">
                                <Text className="font-bold text-fpt-blue">{name.at(0)?.toUpperCase()}</Text>
                            </View>
                            <View className="min-w-0 flex-1">
                                <Text className="text-sm font-semibold text-slate-900">{name}</Text>
                                {email ? <Text className="mt-0.5 text-xs text-slate-600">{email}</Text> : null}
                            </View>
                            {item.status ? <FptBadge status={item.status} size="sm" /> : null}
                        </View>
                        {phone || email ? (
                            <View className="mt-2 flex-row flex-wrap justify-end gap-2 border-t border-slate-100 pt-1">
                                {phone ? <Contact label="Gọi điện" name={name} icon="call-outline" url={'tel:' + phone} /> : null}
                                {email ? <Contact label="Gửi email" name={name} icon="mail-outline" url={'mailto:' + email} /> : null}
                            </View>
                        ) : null}
                    </View>
                );
            })}
        </View>
    );
}

function Contact({ label, name, icon, url }: {
    label: string; name: string; icon: 'call-outline' | 'mail-outline'; url: string;
}) {
    return (
        <Pressable accessibilityRole="button" accessibilityLabel={`${label} · ${name}`}
            className="min-h-[44px] flex-row items-center gap-2 px-2"
            onPress={() => void Linking.openURL(url).catch(() => Alert.alert('Không mở được ứng dụng liên hệ'))}>
            <Ionicons name={icon} size={16} color="#0050B3" />
            <Text className="text-sm font-semibold text-fpt-blue">{label}</Text>
        </Pressable>
    );
}
