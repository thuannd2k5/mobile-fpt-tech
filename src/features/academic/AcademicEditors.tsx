import { useState, type ReactNode } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import dayjs from 'dayjs';
import { FptButton, FptDatePicker, FptHeader, FptInput, FptTimePicker, formatDateVi } from '@/components/common';
import FptErrorBanner from '@/components/common/FptErrorBanner';
import { fetchMakeupOptions } from '@/api/academic';
import type { AttendanceEntry, AttendanceStatus, ClassSession, Grade, GradeDraft, MakeupOption, SessionChange } from '@/api/academic';
import { workflowError } from '@/api/response';
import type { IPortalEnrollment, IRoom } from '@/types/backend';
import { ManagerChoice } from '@/features/manager/ManagerChoice';
import { scheduleDayLabel } from './ScheduleWeek';

export const attendanceLabels: Record<AttendanceStatus, string> = {
    PRESENT: 'Có mặt', LATE: 'Đi muộn', ABSENT: 'Vắng', EXCUSED: 'Có phép',
};
const attendanceStyles: Record<AttendanceStatus, { icon: keyof typeof Ionicons.glyphMap; color: string; active: string }> = {
    PRESENT: { icon: 'checkmark-circle-outline', color: '#166534', active: 'border-green-300 bg-green-50' },
    LATE: { icon: 'time-outline', color: '#92400E', active: 'border-amber-300 bg-amber-50' },
    ABSENT: { icon: 'close-circle-outline', color: '#B91C1C', active: 'border-red-300 bg-red-50' },
    EXCUSED: { icon: 'document-text-outline', color: '#1E40AF', active: 'border-blue-300 bg-blue-50' },
};
const attendanceOptions = Object.keys(attendanceLabels) as AttendanceStatus[];

type EditorState = { saving: boolean; cancel: () => void; error?: string };

function EditorDialog({ title, subtitle, saving, cancel, error, submitLabel, canSubmit = true, onSubmit, children }: EditorState & {
    title: string;
    subtitle: string;
    submitLabel: string;
    canSubmit?: boolean;
    onSubmit: () => void;
    children: ReactNode;
}) {
    const close = () => { if (!saving) cancel(); };
    return (
        <Modal animationType="slide" onRequestClose={close}>
            <SafeAreaView edges={['bottom']} className="flex-1 bg-white" accessibilityViewIsModal>
                <FptHeader safeArea showBack onBack={close} title={title} subtitle={subtitle} />
                <KeyboardAvoidingView className="flex-1" behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
                    {error ? <FptErrorBanner message={error} /> : null}
                    <ScrollView className="flex-1 bg-fpt-grayBg" keyboardShouldPersistTaps="handled"
                        contentContainerStyle={{ padding: 16, paddingBottom: 24 }}>
                        <View className="w-full max-w-[580px] self-center">{children}</View>
                    </ScrollView>
                    <View className="border-t border-slate-200 bg-white px-4 py-3">
                        <FptButton className="w-full max-w-[580px] self-center" title={submitLabel}
                            variant="secondary" disabled={!canSubmit} loading={saving} onPress={onSubmit} />
                    </View>
                </KeyboardAvoidingView>
            </SafeAreaView>
        </Modal>
    );
}

export function AttendanceEditor({ session, learners, saving, cancel, error, save }: EditorState & {
    session: ClassSession;
    learners: IPortalEnrollment[];
    save: (entries: AttendanceEntry[]) => void;
}) {
    const [marks, setMarks] = useState<Partial<Record<string, AttendanceStatus>>>(() =>
        Object.fromEntries(session.attendance?.map(item => [item.enrollment_id, item.status]) || []));
    const [search, setSearch] = useState('');
    const entries = learners.flatMap(({ _id }) => _id && marks[_id] ? [{ enrollment_id: _id, status: marks[_id] }] : []);
    const visible = learners.filter(item => (item.student_id?.name || '').toLowerCase().includes(search.trim().toLowerCase()));
    return (
        <EditorDialog title="Điểm danh" subtitle={`${scheduleDayLabel(session.date)} · ${session.start_time}–${session.end_time}`}
            saving={saving} cancel={cancel} error={error} submitLabel="Lưu điểm danh"
            canSubmit={entries.length > 0} onSubmit={() => save(entries)}>
            <View className="mb-3 rounded-2xl border border-blue-100 bg-blue-50 p-4">
                <Text className="text-lg font-bold text-fpt-blue">{entries.length}/{learners.length} đã đánh dấu</Text>
                <View className="my-3 h-1.5 overflow-hidden rounded-full bg-blue-100">
                    <View className="h-full rounded-full bg-fpt-blue" style={{ width: `${learners.length ? (entries.length / learners.length) * 100 : 0}%` }} />
                </View>
                <Pressable accessibilityRole="button" disabled={saving || !learners.length}
                    className="min-h-[44px] flex-row items-center gap-2"
                    onPress={() => setMarks(Object.fromEntries(learners.flatMap(item => item._id ? [[item._id, 'PRESENT']] : [])))}>
                    <Ionicons name="checkmark-done-outline" size={19} color="#0050B3" />
                    <Text className="text-sm font-semibold text-fpt-blue">Đánh dấu cả lớp có mặt</Text>
                </Pressable>
            </View>
            {learners.length > 8 ? <FptInput label="Tìm học viên" value={search} onChangeText={setSearch}
                icon={<Ionicons name="search-outline" size={18} color="#64748B" />} /> : null}
            {visible.length ? visible.map(item => {
                const id = item._id!;
                const name = item.student_id?.name || 'Học viên';
                return (
                    <View key={id} className="mb-2.5 rounded-2xl border border-slate-200 bg-white p-3">
                        <Text className="mb-2 text-sm font-semibold text-slate-900">{name}</Text>
                        <View className="flex-row flex-wrap justify-between gap-y-1.5">
                            {attendanceOptions.map(status => {
                                const selected = marks[id] === status;
                                const tone = attendanceStyles[status];
                                return (
                                    <Pressable key={status} accessibilityRole="button" accessibilityLabel={`${name} · ${attendanceLabels[status]}`}
                                        accessibilityState={{ selected }} disabled={saving} onPress={() => setMarks(previous => ({ ...previous, [id]: status }))}
                                        className={`min-h-[44px] w-[49%] flex-row items-center justify-center gap-1.5 rounded-xl border px-2 ${selected ? tone.active : 'border-slate-200 bg-white'}`}>
                                        <Ionicons name={tone.icon} size={17} color={selected ? tone.color : '#64748B'} />
                                        <Text className="text-xs font-semibold" style={{ color: selected ? tone.color : '#475569' }}>{attendanceLabels[status]}</Text>
                                    </Pressable>
                                );
                            })}
                        </View>
                    </View>
                );
            }) : <Text className="p-3 text-sm text-slate-600">Không có học viên phù hợp.</Text>}
        </EditorDialog>
    );
}

export function GradeEditor({ grade, name, saving, cancel, error: serverError, save }: EditorState & {
    grade?: Grade;
    name: string;
    save: (draft: GradeDraft) => void;
}) {
    const [midterm, setMidterm] = useState(grade?.midterm?.toString() || '');
    const [final, setFinal] = useState(grade?.final?.toString() || '');
    const [note, setNote] = useState(grade?.note || '');
    const [published, setPublished] = useState(grade?.published || false);
    const [error, setError] = useState('');
    const submit = () => {
        const values = [midterm, final].map(value => value.trim().replace(',', '.'));
        if (values.some(value => value && (!/^\d+(?:\.\d{1,2})?$/.test(value) || Number(value) > 10))) {
            setError('Điểm phải nằm trong khoảng 0–10, tối đa hai chữ số thập phân.');
            return;
        }
        if (published && !values.some(Boolean) && !note.trim()) {
            setError('Hãy nhập điểm hoặc nhận xét trước khi công bố.');
            return;
        }
        setError('');
        save({
            midterm: values[0] ? Number(values[0]) : null, final: values[1] ? Number(values[1]) : null,
            note: note.trim(), published, revision: grade?.revision ?? 0,
        });
    };
    return (
        <EditorDialog title="Kết quả học tập" subtitle={name} saving={saving} cancel={cancel}
            error={error || serverError} submitLabel={published ? 'Lưu và công bố' : 'Lưu bản nháp'} onSubmit={submit}>
            <View className="rounded-2xl border border-slate-200 bg-white p-4">
                <Text className="mb-3 text-sm font-bold text-slate-900">Điểm theo thang 10</Text>
                <View className="flex-row gap-3">
                    <View className="min-w-0 flex-1"><FptInput label="Giữa kỳ" value={midterm} onChangeText={setMidterm}
                        placeholder="—" keyboardType="decimal-pad" editable={!saving} /></View>
                    <View className="min-w-0 flex-1"><FptInput label="Cuối kỳ" value={final} onChangeText={setFinal}
                        placeholder="—" keyboardType="decimal-pad" editable={!saving} /></View>
                </View>
                <FptInput label="Nhận xét" value={note} onChangeText={setNote} maxLength={1000} multiline
                    placeholder="Nhập nhận xét cho học viên" editable={!saving} containerClassName="mb-0" />
            </View>
            <View className="mt-3 flex-row items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4">
                <View className="flex-1">
                    <Text className="text-sm font-semibold text-slate-900">Cho học viên xem kết quả</Text>
                    <Text className="mt-1 text-xs leading-5 text-slate-600">{published ? 'Học viên sẽ thấy điểm sau khi lưu.' : 'Kết quả được lưu dưới dạng bản nháp.'}</Text>
                </View>
                <Switch accessibilityLabel="Cho học viên xem kết quả" value={published} onValueChange={setPublished}
                    disabled={saving} trackColor={{ true: '#0050B3', false: '#CBD5E1' }} />
            </View>
        </EditorDialog>
    );
}

export function SessionEditor({ classId, session, rooms, saving, cancel, error, loadingRooms, save }: EditorState & {
    classId: string;
    session: ClassSession;
    rooms: IRoom[];
    loadingRooms: boolean;
    save: (change: SessionChange) => void;
}) {
    const [date, setDate] = useState(session.date);
    const [start, setStart] = useState(session.start_time);
    const [end, setEnd] = useState(session.end_time);
    const [room, setRoom] = useState(session.room);
    const [note, setNote] = useState(session.note);
    const [cancelled, setCancelled] = useState(session.cancelled);
    const [options, setOptions] = useState<MakeupOption[]>();
    const [loadingOptions, setLoadingOptions] = useState(false);
    const [suggestionError, setSuggestionError] = useState('');
    const valid = cancelled || (!!date && !!room && !!start && end > start);

    const suggest = async () => {
        setLoadingOptions(true);
        setSuggestionError('');
        setOptions(undefined);
        const today = dayjs().format('YYYY-MM-DD');
        const from = date && date >= today ? date : today;
        try {
            setOptions(await fetchMakeupOptions(classId, session.original_date, { from, to: dayjs(from).add(14, 'day').format('YYYY-MM-DD') }));
        } catch (err) { setSuggestionError(workflowError(err, 'Không thể đề xuất lịch học bù.')); }
        finally { setLoadingOptions(false); }
    };
    return (
        <EditorDialog title="Điều chỉnh buổi học" subtitle={`Lịch gốc: ${formatDateVi(session.original_date)}`}
            saving={saving} cancel={cancel} error={error} submitLabel={cancelled ? 'Lưu trạng thái hủy' : 'Lưu thay đổi'}
            canSubmit={valid} onSubmit={() => save({
                date, start_time: start, end_time: end, room, cancelled, note, revision: session.revision,
            })}>
            <View className="mb-3 flex-row items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4">
                <View className="flex-1">
                    <Text className="text-sm font-semibold text-slate-900">Hủy buổi học</Text>
                    {cancelled ? <Text className="mt-1 text-xs text-slate-600">Buổi học sẽ được đánh dấu đã hủy trên lịch lớp.</Text> : null}
                </View>
                <Switch accessibilityLabel="Hủy buổi học" value={cancelled} onValueChange={setCancelled}
                    disabled={saving} trackColor={{ true: '#B91C1C', false: '#CBD5E1' }} />
            </View>
            <FptButton title="Gợi ý lịch học bù" variant="outline" loading={loadingOptions}
                className="mb-3" disabled={saving} onPress={() => void suggest()} />
            {suggestionError ? <FptErrorBanner message={suggestionError} /> : null}
            {options?.length === 0 ? <Text className="mb-3 text-sm text-slate-700">Chưa có khung giờ phù hợp trong 15 ngày kể từ ngày đã chọn.</Text> : null}
            {options?.map((item) => {
                const selected = !cancelled && date === item.date && start === item.start_time && room === item.room;
                return <Pressable key={`${item.date}/${item.start_time}`} accessibilityRole="button" accessibilityState={{ selected }}
                    disabled={saving} className={`mb-2 rounded-xl border p-3 ${selected ? 'border-fpt-orange bg-orange-50' : 'border-slate-200 bg-white'}`}
                    onPress={() => {
                        setDate(item.date); setStart(item.start_time); setEnd(item.end_time); setRoom(item.room); setCancelled(false);
                    }}>
                    <Text className="text-sm font-bold text-slate-900">{formatDateVi(item.date)} · {item.start_time}–{item.end_time} · Phòng {item.room}</Text>
                    <Text className="mt-1 text-xs text-slate-600">{item.conflicts} học viên trùng lịch · {item.teacher_available ? 'Giảng viên báo rảnh' : 'Chưa xác nhận lịch rảnh'}</Text>
                </Pressable>;
            })}
            <View className="rounded-2xl border border-slate-200 bg-white p-4">
                {!cancelled ? <>
                    <FptDatePicker label="Ngày học" value={date} onChange={setDate} disabled={saving} />
                    <View className="flex-row gap-2">
                        <View className="min-w-0 flex-1"><FptTimePicker label="Bắt đầu" value={start} onChange={setStart} disabled={saving} /></View>
                        <View className="min-w-0 flex-1"><FptTimePicker label="Kết thúc" value={end} onChange={setEnd} disabled={saving} /></View>
                    </View>
                    <ManagerChoice label={loadingRooms ? 'Đang tải phòng học…' : 'Phòng học'} value={room} onSelect={setRoom}
                        disabled={saving || loadingRooms || !rooms.length} options={rooms.map(item => ({ id: item.name, title: item.name }))} />
                    {room && !rooms.some(item => item.name === room) ? <Text className="mb-3 text-xs text-slate-600">Phòng hiện tại: {room}</Text> : null}
                </> : null}
                <FptInput label="Ghi chú cho lớp" value={note} onChangeText={setNote} maxLength={500}
                    editable={!saving} multiline containerClassName="mb-0" />
            </View>
        </EditorDialog>
    );
}
