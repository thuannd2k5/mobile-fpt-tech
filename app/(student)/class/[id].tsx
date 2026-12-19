import { useCallback, useEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { callFetchClassroomById } from '@/api';
import type { IClassroom } from '@/types/backend';
import { FptButton, FptEmptyState, FptHeader, FptLoading } from '@/components/common';
import FptErrorBanner from '@/components/common/FptErrorBanner';
import ClassAcademicPanel from '@/features/academic/ClassAcademicPanel';
import { ClassOverview } from '@/features/academic/ClassOverview';

export default function ClassDetailScreen() {
    const { id, date } = useLocalSearchParams<{ id: string; date?: string }>();
    const router = useRouter();
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(true);
    const [classroom, setClassroom] = useState<IClassroom | null>(null);
    const load = useCallback(async () => {
        setError('');
        setLoading(true);
        try {
            const response = id ? await callFetchClassroomById(id) : undefined;
            setClassroom(response?.data?._id ? response.data : null);
        } catch {
            setClassroom(null);
            setError('Không tải được thông tin lớp.');
        } finally {
            setLoading(false);
        }
    }, [id]);
    useEffect(() => { void load(); }, [load]);

    return (
        <View className="flex-1 bg-fpt-grayBg">
            <FptHeader safeArea title="Lớp học của tôi" showBack />
            <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 32 }}>
                <View className="w-full max-w-[640px] self-center">
                    {error ? <FptErrorBanner message={error} onRetry={() => void load()} /> : null}
                    {loading ? <FptLoading fullScreen={false} message="Đang tải lớp học…" /> : classroom ? <>
                        <ClassOverview classroom={classroom} />
                        <FptButton title="Bài kiểm tra của lớp" variant="outline" className="mb-3"
                            onPress={() => router.push({ pathname: '/(common)/class-quizzes/[id]', params: { id } })} />
                        <ClassAcademicPanel key={id + (date || '')} id={id} mode="student" selectedDate={date}
                            firstDate={classroom.start_date} lastDate={classroom.end_date} />
                    </> : !error ? <FptEmptyState title="Không tìm thấy lớp học" icon="school-outline" /> : null}
                </View>
            </ScrollView>
        </View>
    );
}
