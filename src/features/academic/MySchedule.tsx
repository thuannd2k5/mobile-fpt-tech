import { useCallback, useState } from 'react';
import { useFocusEffect, useRouter } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { FptEmptyState, FptLoading } from '@/components/common';
import FptErrorBanner from '@/components/common/FptErrorBanner';
import { fetchMySchedule, ScheduledClass } from '@/api/academic';
import { workflowError } from '@/api/response';
import { scheduleDayLabel, scheduleWeek, SessionCard, WeekSelector } from './ScheduleWeek';

export default function MySchedule({ teacher = false }: { teacher?: boolean }) {
    const router = useRouter();
    const [offset, setOffset] = useState(0);
    const [selectedDate, setSelectedDate] = useState<string>();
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

    const dates = [...new Set(sessions.map(item => item.date))];
    const visibleDates = selectedDate ? dates.filter(date => date === selectedDate) : dates;
    return (
        <View className="mb-4">
            <WeekSelector offset={offset} disabled={busy} daysWithSessions={busy || error ? undefined : new Set(dates)}
                selectedDate={selectedDate} onSelectDate={setSelectedDate}
                onChange={value => { setSelectedDate(undefined); setOffset(value); }} />
            {busy ? <FptLoading fullScreen={false} /> : error ? <FptErrorBanner message={error} onRetry={() => setRetry(value => value + 1)} /> : (
                <>
                    {selectedDate ? (
                        <Pressable accessibilityRole="button" onPress={() => setSelectedDate(undefined)}
                            className="mb-1 min-h-[44px] self-end justify-center px-1">
                            <Text className="text-sm font-semibold text-fpt-blue">Xem cả tuần</Text>
                        </Pressable>
                    ) : null}
                    {visibleDates.length ? visibleDates.map(date => (
                        <View key={date} className="mb-2">
                            <Text accessibilityRole="header" className="mb-2 text-sm font-bold text-slate-700">{scheduleDayLabel(date)}</Text>
                            {sessions.filter(item => item.date === date).map(item => (
                                <SessionCard key={item.class_id + item.original_date} title={item.class_name || 'Lớp học'} session={item}
                                    action={{ label: 'Xem lớp', onPress: () => router.push(teacher
                                        ? { pathname: '/(teacher)/class-detail/[id]', params: { id: item.class_id, date: item.date } }
                                        : { pathname: '/(student)/class/[id]', params: { id: item.class_id, date: item.date } }) }} />
                            ))}
                        </View>
                    )) : <FptEmptyState title={teacher ? 'Không có buổi dạy' : 'Không có buổi học'}
                        description={selectedDate ? scheduleDayLabel(selectedDate) : 'Chưa có lịch trong tuần đang xem.'} icon="calendar-outline" />}
                </>
            )}
        </View>
    );
}
