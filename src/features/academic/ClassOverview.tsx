import { Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { FptBadge, formatDateVi, formatWeekdaysLabel } from '@/components/common';
import type { IClassroom } from '@/types/backend';

export function ClassOverview({ classroom, studentCount }: {
    classroom: Pick<IClassroom, 'class_name' | 'status' | 'room' | 'days_of_week' | 'start_time' | 'end_time' | 'start_date' | 'end_date' | 'max_student'>;
    studentCount?: number;
}) {
    const dates = [formatDateVi(classroom.start_date), formatDateVi(classroom.end_date)].filter(Boolean);
    const time = [classroom.start_time, classroom.end_time].filter(Boolean).join(' – ');
    return (
        <View className="mb-4 rounded-3xl border border-slate-200 bg-white p-4">
            <View className="flex-row flex-wrap items-start justify-between gap-2">
                <Text accessibilityRole="header" className="min-w-[140px] flex-1 text-[22px] font-bold leading-7 text-slate-900">
                    {classroom.class_name || 'Lớp học'}
                </Text>
                {classroom.status ? <FptBadge status={classroom.status} size="sm" /> : null}
            </View>
            <View className="mt-4 flex-row gap-2">
                <OverviewFact icon="location-outline" label="Phòng học" value={classroom.room || 'Chưa xếp'} />
                <OverviewFact icon="time-outline" label="Khung giờ" value={time || 'Chưa xếp'} />
            </View>
            {classroom.days_of_week?.length || dates.length || studentCount !== undefined || classroom.max_student ? (
                <View className="mt-3 gap-1.5">
                    {classroom.days_of_week?.length ? <OverviewNote icon="calendar-outline" text={formatWeekdaysLabel(classroom.days_of_week)} /> : null}
                    {dates.length ? <OverviewNote icon="calendar-number-outline" text={dates.join(' – ')} /> : null}
                    {studentCount !== undefined ? <OverviewNote icon="people-outline"
                        text={`${studentCount}${classroom.max_student ? ` / ${classroom.max_student}` : ''} học viên`} />
                        : classroom.max_student ? <OverviewNote icon="people-outline" text={`Tối đa ${classroom.max_student} học viên`} /> : null}
                </View>
            ) : null}
        </View>
    );
}

function OverviewFact({ icon, label, value }: {
    icon: 'time-outline' | 'location-outline';
    label: string;
    value: string;
}) {
    return (
        <View className="flex-1 rounded-xl bg-slate-50 p-2.5">
            <View className="flex-row items-center gap-1.5">
                <Ionicons name={icon} size={15} color="#0050B3" />
                <Text className="text-xs font-medium text-slate-600">{label}</Text>
            </View>
            <Text className="mt-1 text-sm font-semibold text-slate-900">{value}</Text>
        </View>
    );
}

function OverviewNote({ icon, text }: {
    icon: 'calendar-outline' | 'calendar-number-outline' | 'people-outline';
    text: string;
}) {
    return (
        <View className="flex-row items-center gap-2">
            <Ionicons name={icon} size={16} color="#64748B" />
            <Text className="flex-1 text-xs leading-5 text-slate-600">{text}</Text>
        </View>
    );
}
