import dayjs from 'dayjs';
import { Text, View } from 'react-native';
import { FptButton, formatDateVi } from '@/components/common';
import type { ClassSession } from '@/api/academic';

const dateInVietnam = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Ho_Chi_Minh' });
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

export function WeekSelector({ offset, onChange, disabled }: {
    offset: number;
    onChange: (offset: number) => void;
    disabled?: boolean;
}) {
    const { from, to } = scheduleWeek(offset);
    return (
        <View className="mb-4 rounded-2xl border border-slate-200 bg-white p-3">
            <Text className="mb-2 text-center text-sm font-bold text-slate-900">{formatDateVi(from)} – {formatDateVi(to)}</Text>
            <View className="flex-row justify-between gap-1">
                <FptButton title="Tuần trước" size="sm" variant="ghost" disabled={disabled} onPress={() => onChange(offset - 1)} />
                <FptButton title="Tuần này" size="sm" variant="ghost" disabled={disabled || offset === 0} onPress={() => onChange(0)} />
                <FptButton title="Tuần sau" size="sm" variant="ghost" disabled={disabled} onPress={() => onChange(offset + 1)} />
            </View>
        </View>
    );
}

export function sessionDescription(session: ClassSession, includeDate = true) {
    return [
        includeDate ? formatDateVi(session.date) : '',
        `${session.start_time} – ${session.end_time}`,
        session.room ? `Phòng ${session.room}` : 'Chưa xếp phòng',
        session.cancelled ? 'Đã hủy' : session.date !== session.original_date ? `Dời từ ${formatDateVi(session.original_date)}` : '',
        session.note,
    ].filter(Boolean).join(' · ');
}
