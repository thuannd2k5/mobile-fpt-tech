import dayjs from 'dayjs';
import { Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { formatDateVi } from '@/components/common';
import type { ClassSession } from '@/api/academic';

const dateInVietnam = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Ho_Chi_Minh' });
const weekdayLabels = ['Th 2', 'Th 3', 'Th 4', 'Th 5', 'Th 6', 'Th 7', 'CN'];

export const todayInVietnam = () => dateInVietnam.format(new Date());

export function scheduleWeek(offset: number) {
    const today = dayjs(todayInVietnam());
    const monday = today.subtract((today.day() + 6) % 7, 'day').add(offset, 'week');
    return { from: monday.format('YYYY-MM-DD'), to: monday.add(6, 'day').format('YYYY-MM-DD') };
}

export function weekOffsetFor(date?: string) {
    if (!date || !dayjs(date).isValid()) return 0;
    return Math.floor(dayjs(date).diff(dayjs(scheduleWeek(0).from), 'day') / 7);
}

export function WeekSelector({ offset, onChange, disabled, daysWithSessions, selectedDate, onSelectDate }: {
    offset: number;
    onChange: (offset: number) => void;
    disabled?: boolean;
    daysWithSessions?: ReadonlySet<string>;
    selectedDate?: string;
    onSelectDate?: (date: string | undefined) => void;
}) {
    const { from, to } = scheduleWeek(offset);
    const today = todayInVietnam();
    return (
        <View className="mb-4 rounded-3xl border border-slate-200 bg-white p-3">
            <View className="flex-row items-center gap-2">
                <WeekArrow label="Tuần trước" icon="chevron-back" disabled={disabled} onPress={() => onChange(offset - 1)} />
                <Pressable accessibilityRole={offset === 0 ? undefined : 'button'}
                    accessibilityLabel={offset === 0 ? undefined : 'Về tuần này'}
                    disabled={disabled || offset === 0} onPress={() => onChange(0)}
                    className="min-h-[44px] flex-1 items-center justify-center px-1">
                    <Text className="text-center text-sm font-bold text-slate-900">
                        {dayjs(from).format('DD/MM')} – {formatDateVi(to)}
                    </Text>
                    <Text className={`mt-0.5 text-xs font-medium ${offset === 0 ? 'text-slate-500' : 'text-fpt-blue'}`}>
                        {offset === 0 ? 'Tuần này' : 'Về tuần này'}
                    </Text>
                </Pressable>
                <WeekArrow label="Tuần sau" icon="chevron-forward" disabled={disabled} onPress={() => onChange(offset + 1)} />
            </View>
            {onSelectDate ? (
                <View className="mt-3 flex-row gap-0.5 border-t border-slate-100 pt-3">
                    {weekdayLabels.map((label, index) => {
                        const date = dayjs(from).add(index, 'day').format('YYYY-MM-DD');
                        const selected = date === selectedDate;
                        const isToday = date === today;
                        const hasSessions = daysWithSessions?.has(date);
                        return (
                            <Pressable key={date} accessibilityRole="button" accessibilityState={{ selected }}
                                accessibilityLabel={`${label}, ${formatDateVi(date)}${hasSessions ? ', có lịch' : ''}`}
                                disabled={disabled} onPress={() => onSelectDate(selected ? undefined : date)}
                                className={`min-h-[62px] flex-1 items-center justify-center rounded-xl border py-1 ${selected ? 'border-fpt-blue bg-fpt-blue' : isToday ? 'border-blue-100 bg-blue-50' : 'border-transparent'}`}>
                                <Text className={`text-[11px] font-medium ${selected ? 'text-white' : 'text-slate-500'}`}>{label}</Text>
                                <Text className={`mt-0.5 text-base font-bold ${selected ? 'text-white' : isToday ? 'text-fpt-blue' : 'text-slate-900'}`}>{dayjs(date).date()}</Text>
                                <View className={`mt-1 h-1 w-1 rounded-full ${hasSessions ? selected ? 'bg-white' : 'bg-fpt-blue' : 'bg-transparent'}`} />
                            </Pressable>
                        );
                    })}
                </View>
            ) : null}
        </View>
    );
}

function WeekArrow({ label, icon, disabled, onPress }: {
    label: string;
    icon: 'chevron-back' | 'chevron-forward';
    disabled?: boolean;
    onPress: () => void;
}) {
    return (
        <Pressable accessibilityRole="button" accessibilityLabel={label} disabled={disabled} onPress={onPress}
            className="h-11 w-11 items-center justify-center rounded-xl bg-slate-100 active:bg-blue-100">
            <Ionicons name={icon} size={19} color={disabled ? '#94A3B8' : '#0050B3'} />
        </Pressable>
    );
}

export function scheduleDayLabel(date: string) {
    const weekday = (dayjs(date).day() + 6) % 7;
    const label = weekday === 6 ? 'Chủ nhật' : `Thứ ${weekday + 2}`;
    return `${label}, ${dayjs(date).format('DD/MM')}`;
}

export function SessionCard({ session, title, detail, action }: {
    session: ClassSession;
    title: string;
    detail?: string;
    action?: { label: string; onPress: () => void };
}) {
    const moved = session.date !== session.original_date;
    return (
        <View className="mb-2.5 rounded-2xl border border-slate-200 bg-white px-4 py-3">
            <View className="flex-row items-start gap-2">
                <Text className="flex-1 text-base font-semibold leading-6 text-slate-900">{title}</Text>
                {session.cancelled || moved ? (
                    <View className={`mt-0.5 rounded-full px-2 py-1 ${session.cancelled ? 'bg-red-50' : 'bg-amber-50'}`}>
                        <Text className={`text-xs font-semibold ${session.cancelled ? 'text-red-700' : 'text-amber-800'}`}>
                            {session.cancelled ? 'Đã hủy' : 'Đổi lịch'}
                        </Text>
                    </View>
                ) : null}
            </View>
            <View className="mt-2 flex-row flex-wrap gap-x-4 gap-y-1.5">
                <SessionFact icon="time-outline" text={`${session.start_time} – ${session.end_time}`} />
                <SessionFact icon="location-outline" text={session.room ? `Phòng ${session.room}` : 'Chưa xếp phòng'} />
            </View>
            {moved && !session.cancelled ? <Text className="mt-2 text-xs font-medium text-amber-800">Dời từ {formatDateVi(session.original_date)}</Text> : null}
            {session.note ? <Text className="mt-2 text-sm leading-5 text-slate-600">{session.note}</Text> : null}
            {detail || action ? (
                <View className="mt-2 flex-row flex-wrap items-center justify-end gap-x-2 border-t border-slate-100">
                    {detail ? <Text className="mr-auto py-2 text-xs font-medium text-slate-600">{detail}</Text> : null}
                    {action ? (
                        <Pressable accessibilityRole="button" accessibilityLabel={`${action.label} · ${title}`}
                            className="min-h-[44px] flex-row items-center gap-1" onPress={action.onPress}>
                            <Text className="text-sm font-semibold text-fpt-blue">{action.label}</Text>
                            <Ionicons name="chevron-forward" size={15} color="#0050B3" />
                        </Pressable>
                    ) : null}
                </View>
            ) : null}
        </View>
    );
}

function SessionFact({ icon, text }: { icon: 'time-outline' | 'location-outline'; text: string }) {
    return (
        <View className="flex-row items-center gap-1.5">
            <Ionicons name={icon} size={15} color="#64748B" />
            <Text className="text-xs font-medium text-slate-700">{text}</Text>
        </View>
    );
}
