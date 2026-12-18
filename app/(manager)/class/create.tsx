import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import dayjs from 'dayjs';
import { createManagerClass, fetchAvailableRooms, fetchManagerClassOptions, managerErrorMessage, ManagerPerson } from '@/api/manager';
import { ICourse, IRoom } from '@/types/backend';
import { useAppSelector } from '@/redux/hooks';
import { canUse } from '@/utils/permissions';
import { RoleScreen, RoleSection } from '@/components/common/RoleScreen';
import { FptInput } from '@/components/common/FptInput';
import { FptTimePicker } from '@/components/common/FptTimePicker';
import { FptWeekdayPicker, formatWeekdaysLabel } from '@/components/common/FptWeekdayPicker';
import { FptDatePicker } from '@/components/common/FptDatePicker';
import { FptButton } from '@/components/common/FptButton';
import FptErrorBanner from '@/components/common/FptErrorBanner';
import { FptLoading } from '@/components/common/FptLoading';
import { FptEmptyState } from '@/components/common/FptEmptyState';
import { ManagerChoice } from '@/features/manager/ManagerChoice';
import { useTeacherAvailability } from '@/features/manager/useTeacherAvailability';

export default function ManagerCreateClass() {
    const router = useRouter();
    const permissions = useAppSelector((state) => state.account.user.permissions);
    const allowed = canUse(permissions, 'POST', '/api/v1/classrooms');
    const [courses, setCourses] = useState<ICourse[]>([]);
    const [teachers, setTeachers] = useState<ManagerPerson[]>([]);
    const [rooms, setRooms] = useState<IRoom[]>([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const [formError, setFormError] = useState('');
    const [created, setCreated] = useState(false);
    const [courseId, setCourseId] = useState('');
    const [teacherId, setTeacherId] = useState('');
    const [name, setName] = useState('');
    const [room, setRoom] = useState('');
    const [capacity, setCapacity] = useState('');
    const [start, setStart] = useState('');
    const [end, setEnd] = useState('');
    const [daysOfWeek, setDaysOfWeek] = useState<string[]>(['Monday', 'Wednesday', 'Friday']);
    const [startDate, setStartDate] = useState(() => dayjs().format('YYYY-MM-DD'));
    const [endDate, setEndDate] = useState(() => dayjs().add(3, 'month').format('YYYY-MM-DD'));
    const availability = useTeacherAvailability(teachers, allowed, daysOfWeek.join(','), start, end, startDate, endDate);
    const load = useCallback(async () => {
        if (!allowed) { setLoading(false); return; }
        setLoading(true); setError('');
        try {
            const [options, availableRooms] = await Promise.all([
                fetchManagerClassOptions(),
                fetchAvailableRooms().catch(() => [] as IRoom[]),
            ]);
            setCourses(options.courses);
            setTeachers(options.teachers);
            setRooms(availableRooms);
        }
        catch (err) { setError(managerErrorMessage(err)); }
        finally { setLoading(false); }
    }, [allowed]);
    useFocusEffect(useCallback(() => { void load(); }, [load]));

    useEffect(() => {
        const time = /^([01]\d|2[0-3]):[0-5]\d$/;
        if (!allowed || !time.test(start.trim()) || !time.test(end.trim()) || start.trim() >= end.trim()) {
            return;
        }
        let cancelled = false;
        void fetchAvailableRooms(start.trim(), end.trim(), undefined, daysOfWeek, startDate, endDate)
            .then((nextRooms) => {
                if (cancelled) return;
                setRooms(nextRooms);
                if (room && !nextRooms.some((item) => item.name === room && item.isFreeInSlot !== false)) {
                    setRoom('');
                }
            })
            .catch(() => {});
        return () => { cancelled = true; };
    }, [allowed, end, room, start, daysOfWeek, startDate, endDate]);

    const freeRooms = useMemo(
        () => rooms.filter((item) => item.isFreeInSlot !== false),
        [rooms],
    );

    const submit = async () => {
        if (!allowed || saving) return;
        setFormError('');
        if (availability.blocked(teacherId)) {
            setFormError('Giảng viên đã chọn bận hoặc trùng lịch. Hãy chọn giảng viên khác.'); return;
        }
        if (!courses.some((course) => course._id === courseId) || !teachers.some((teacher) => teacher._id === teacherId) || !name.trim() || !room.trim()) {
            setFormError('Vui lòng chọn khóa học, giảng viên và điền tên lớp, phòng học.'); return;
        }
        if (!/^\d+$/.test(capacity) || !Number.isSafeInteger(Number(capacity)) || Number(capacity) <= 0) {
            setFormError('Sĩ số tối đa phải là số nguyên lớn hơn 0.'); return;
        }
        const time = /^([01]\d|2[0-3]):[0-5]\d$/;
        if (!time.test(start.trim()) || !time.test(end.trim()) || start.trim() >= end.trim()) {
            setFormError('Nhập giờ theo HH:mm (24 giờ), giờ kết thúc phải sau giờ bắt đầu.'); return;
        }
        if (!daysOfWeek.length) {
            setFormError('Vui lòng chọn ít nhất 1 ngày học trong tuần.'); return;
        }
        if (!startDate || !endDate || startDate > endDate) {
            setFormError('Ngày kết thúc phải sau hoặc bằng ngày bắt đầu.'); return;
        }
        setSaving(true);
        try {
            await createManagerClass({
                course_id: courseId,
                teacher_id: teacherId,
                class_name: name.trim(),
                room: room.trim(),
                max_student: String(Number(capacity)),
                start_time: start.trim(),
                end_time: end.trim(),
                days_of_week: daysOfWeek,
                start_date: startDate,
                end_date: endDate,
                status: 'OPEN',
            });
            setCreated(true);
        } catch (err) { setFormError(managerErrorMessage(err, 'Không thể tạo lớp học. Vui lòng thử lại.')); }
        finally { setSaving(false); }
    };

    return <RoleScreen eyebrow="Quản lý đào tạo" title="Mở lớp học" subtitle="Thông tin lớp và người phụ trách">
        <FptButton title="Quay lại" variant="ghost" disabled={saving} className="mb-4" onPress={() => router.back()} />
        {!allowed ? <FptEmptyState title="Chưa có quyền tạo lớp" description="Tài khoản cần được cấp quyền tạo lớp học để thực hiện thao tác này." icon="lock-closed-outline" /> : created ? <FptEmptyState title="Đã tạo lớp học" description={`Lớp ${name.trim()} đã được mở thành công.`} icon="checkmark-circle-outline" actionTitle="Xem danh sách lớp" onAction={() => router.replace('/(manager)/(tabs)/classes' as never)} /> : <>
            {error ? <FptErrorBanner message={error} onRetry={() => void load()} /> : null}
            {loading ? <FptLoading message="Đang tải khóa học và giảng viên..." /> : error ? null : <>
                {!courses.length || !teachers.length || !freeRooms.length ? <View className="mb-4 rounded-2xl bg-orange-50 p-4"><Text className="text-sm leading-6 text-orange-800">{!courses.length ? 'Chưa có khóa học có thể mở lớp. ' : ''}{!teachers.length ? 'Chưa có giảng viên đang hoạt động. Hãy kiểm tra trạng thái giảng viên hoặc nhờ Admin kích hoạt tài khoản. ' : ''}{!freeRooms.length ? 'Không có phòng học trống trong khung giờ đã chọn. Hãy đổi khung giờ hoặc thêm phòng mới.' : ''}</Text></View> : null}
                <RoleSection title="Thông tin lớp học">
                    <ManagerChoice label="Khóa học *" value={courseId} disabled={saving} options={courses.map((course) => ({ id: course._id!, title: course.name, subtitle: [course.level, course.duration].filter(Boolean).join(' • ') }))} onSelect={setCourseId} />
                    <FptInput label="Tên lớp *" value={name} onChangeText={setName} editable={!saving} placeholder="Nhập tên lớp" />
                    <FptWeekdayPicker label="Thứ học trong tuần *" value={daysOfWeek} onChange={setDaysOfWeek} disabled={saving} />
                    <FptDatePicker label="Ngày bắt đầu *" value={startDate} onChange={setStartDate} disabled={saving} />
                    <FptDatePicker label="Ngày kết thúc *" value={endDate} onChange={setEndDate} quickBaseDate={startDate} showDurationPresets disabled={saving} />
                    <FptTimePicker label="Giờ bắt đầu *" value={start} onChange={setStart} disabled={saving} />
                    <FptTimePicker label="Giờ kết thúc *" value={end} onChange={setEnd} disabled={saving} />
                    <ManagerChoice
                        label="Phòng học *"
                        value={room}
                        disabled={saving}
                        options={freeRooms.map((item) => ({
                            id: item.name,
                            title: item.name,
                            subtitle: item.busySlots?.length
                                ? `Trống lịch này · Lớp khác: ${item.busySlots.map((s) => `${s.start_time}-${s.end_time}${s.days_of_week?.length ? ` (${formatWeekdaysLabel(s.days_of_week)})` : ''}`).join(', ')}`
                                : 'Trống cả ngày',
                        }))}
                        onSelect={setRoom}
                    />
                    <FptInput label="Sĩ số tối đa *" value={capacity} onChangeText={setCapacity} editable={!saving} keyboardType="number-pad" placeholder="Nhập số học viên" />
                    {availability.error ? <FptErrorBanner message={availability.error} onRetry={availability.retry} /> : null}
                    {availability.blocked(teacherId) ? <Text className="mb-2 text-sm text-red-700">Giảng viên đã chọn bận hoặc trùng lịch.</Text> : null}
                    <ManagerChoice label="Giảng viên *" value={teacherId} disabled={saving || availability.loading} options={availability.options} onSelect={setTeacherId} />
                </RoleSection>
                {formError ? <Text accessibilityRole="alert" className="mb-4 text-sm leading-6 text-red-700">{formError}</Text> : null}
                <FptButton title="Tạo lớp học" loading={saving} disabled={saving || availability.loading || !courses.length || !availability.options.length || !freeRooms.length} onPress={() => void submit()} />
            </>}
        </>}
    </RoleScreen>;
}
