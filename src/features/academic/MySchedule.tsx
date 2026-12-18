import { useCallback, useState } from 'react';
import { useFocusEffect, useRouter } from 'expo-router';
import { FptEmptyState, FptLoading } from '@/components/common';
import FptErrorBanner from '@/components/common/FptErrorBanner';
import { RoleSection, RoleTile } from '@/components/common/RoleScreen';
import { fetchMySchedule, ScheduledClass } from '@/api/academic';
import { workflowError } from '@/api/response';
import { scheduleWeek, sessionDescription, WeekSelector } from './ScheduleWeek';

export default function MySchedule({ teacher = false }: { teacher?: boolean }) {
    const router = useRouter();
    const [offset, setOffset] = useState(0);
    const [sessions, setSessions] = useState<ScheduledClass[]>([]);
    const [busy, setBusy] = useState(true);
    const [error, setError] = useState('');
    const [retry, setRetry] = useState(0);

    useFocusEffect(useCallback(() => {
        let active = true;
        setBusy(true);
        setError('');
        void fetchMySchedule(scheduleWeek(offset)).then(
            result => { if (active) setSessions(result); },
            reason => { if (active) setError(workflowError(reason, 'Không tải được lịch.')); },
        ).finally(() => { if (active) setBusy(false); });
        return () => { active = false; };
    }, [offset, retry]));

    return (
        <RoleSection title={teacher ? 'Buổi dạy trong tuần' : 'Buổi học trong tuần'}>
            <WeekSelector offset={offset} onChange={setOffset} disabled={busy} />
            {busy ? <FptLoading fullScreen={false} /> : error ? <FptErrorBanner message={error} onRetry={() => setRetry(value => value + 1)} /> : sessions.length ? (
                sessions.map(item => (
                    <RoleTile key={item.class_id + item.original_date} title={item.class_name || 'Lớp học'}
                        subtitle={sessionDescription(item)} icon="calendar-outline"
                        onPress={() => router.push(teacher
                            ? { pathname: '/(teacher)/class-detail/[id]', params: { id: item.class_id, date: item.date } }
                            : { pathname: '/(student)/class/[id]', params: { id: item.class_id, date: item.date } })} />
                ))
            ) : <FptEmptyState title={teacher ? 'Tuần này chưa có buổi dạy' : 'Tuần này chưa có buổi học'} icon="calendar-outline" />}
        </RoleSection>
    );
}
