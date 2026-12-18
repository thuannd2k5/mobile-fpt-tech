import React, { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'expo-router';
import { callFetchMyTeachingClassrooms } from '@/api';
import { IClassroomWithDetails } from '@/types/backend';
import { Ionicons } from '@expo/vector-icons';
import { FptBadge, FptEmptyState, FptInput, FptLoading, FptSegmentedControl } from '@/components/common';
import FptErrorBanner from '@/components/common/FptErrorBanner';
import { RoleScreen, RoleSection, RoleTile } from '@/components/common/RoleScreen';
import MySchedule from '@/features/academic/MySchedule';

export default function TeachingWorkspace() {
    const router = useRouter();
    const [classes, setClasses] = useState<IClassroomWithDetails[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState('');
    const [search, setSearch] = useState('');
    const [section, setSection] = useState<'schedule' | 'classes'>('schedule');
    const load = useCallback(async () => {
        setError('');
        try {
            setClasses(await callFetchMyTeachingClassrooms());
        } catch { setError('Không thể tải các lớp phụ trách. Vui lòng thử lại.'); }
        finally { setLoading(false); setRefreshing(false); }
    }, []);
    useEffect(() => { void load(); }, [load]);
    const filtered = classes.filter(item => [item.class_name, item.course_id?.name, item.room].some(value => value?.toLowerCase().includes(search.trim().toLowerCase())));

    return <RoleScreen eyebrow="Giảng viên" title="Giảng dạy" refreshing={refreshing}
        onRefresh={section === 'classes' ? () => { setRefreshing(true); void load(); } : undefined}>
        <RoleTile title="Tin nhắn" icon="chatbubbles-outline" onPress={() => router.push('/(common)/chat')} />
        <FptSegmentedControl value={section} onChange={setSection} options={[
            { value: 'schedule', label: 'Lịch dạy' }, { value: 'classes', label: 'Lớp phụ trách' },
        ]} />
        {section === 'schedule' ? <MySchedule teacher /> : <>
        {error ? <FptErrorBanner message={error} onRetry={() => { void load(); }} /> : null}
        <FptInput placeholder="Tìm lớp, khóa học hoặc phòng" value={search} onChangeText={setSearch}
            icon={<Ionicons name="search-outline" size={19} color="#64748B" />} />
        <RoleSection title="Lớp tôi phụ trách">
            {loading ? <FptLoading /> : filtered.map(item => <RoleTile key={item._id} title={item.class_name || item.course_id?.name || 'Lớp học'}
                subtitle={[item.course_id?.name, item.room ? `Phòng ${item.room}` : 'Chưa xếp phòng'].filter(Boolean).join(' • ')} icon="school-outline"
                onPress={item._id ? () => router.push(`/(teacher)/class-detail/${item._id}` as any) : undefined}
                trailing={item.status ? <FptBadge status={item.status} size="sm" /> : undefined} />)}
            {!loading && !error && filtered.length === 0 ? <FptEmptyState title="Chưa có lớp phù hợp" description={search ? 'Thử tìm bằng từ khóa khác.' : 'Các lớp được phân công sẽ xuất hiện tại đây.'} /> : null}
        </RoleSection>
        </>}
    </RoleScreen>;
}
