import { useState } from 'react';
import { Switch, Text, View } from 'react-native';
import { FptButton, FptCard, FptDatePicker, FptInput, FptTimePicker, formatDateVi } from '@/components/common';
import FptErrorBanner from '@/components/common/FptErrorBanner';
import { AttendanceEntry, AttendanceStatus, ClassSession, Grade, GradeDraft, SessionChange } from '@/api/academic';
import type { IPortalEnrollment } from '@/types/backend';
import { ManagerChoice } from '@/features/manager/ManagerChoice';
import type { IRoom } from '@/types/backend';

export const attendanceLabels: Record<AttendanceStatus, string> = {
    PRESENT: 'Có mặt', LATE: 'Đi muộn', ABSENT: 'Vắng', EXCUSED: 'Có phép',
};

type EditorState = { saving: boolean; cancel: () => void };

export function AttendanceEditor({ session, learners, saving, cancel, save }: EditorState & {
    session: ClassSession;
    learners: IPortalEnrollment[];
    save: (entries: AttendanceEntry[]) => void;
}) {
    const [marks, setMarks] = useState<Partial<Record<string, AttendanceStatus>>>(() =>
        Object.fromEntries(session.attendance?.map(item => [item.enrollment_id, item.status]) || []));
    const entries = learners.flatMap(({ _id }) => _id && marks[_id] ? [{ enrollment_id: _id, status: marks[_id] }] : []);
    return (
        <FptCard className="mb-4">
            <Text className="mb-3 font-bold text-slate-900">Điểm danh ngày {formatDateVi(session.date)}</Text>
            {learners.length ? <FptButton title="Đánh dấu tất cả có mặt" variant="outline" size="sm" className="mb-3"
                disabled={saving} onPress={() => setMarks(Object.fromEntries(learners.flatMap(item => item._id ? [[item._id, 'PRESENT']] : [])))} />
                : <Text className="mb-3 text-sm text-slate-500">Lớp chưa có học viên đủ điều kiện điểm danh.</Text>}
            {learners.map(item => {
                const id = item._id!;
                return (
                    <View key={id} className="mb-3 border-b border-slate-100 pb-3">
                        <Text className="mb-2 font-semibold text-slate-800">{item.student_id?.name || 'Học viên'}</Text>
                        <View className="flex-row flex-wrap gap-1">
                            {(Object.keys(attendanceLabels) as AttendanceStatus[]).map(status => (
                                <FptButton key={status} title={attendanceLabels[status]} size="sm" disabled={saving}
                                    accessibilityState={{ selected: marks[id] === status }}
                                    variant={marks[id] === status ? 'secondary' : 'ghost'}
                                    onPress={() => setMarks(previous => ({ ...previous, [id]: status }))} />
                            ))}
                        </View>
                    </View>
                );
            })}
            <FptButton title="Lưu điểm danh" loading={saving} disabled={!entries.length} onPress={() => save(entries)} />
            <FptButton title="Đóng" variant="ghost" disabled={saving} onPress={cancel} />
        </FptCard>
    );
}

export function GradeEditor({ grade, name, saving, cancel, save }: EditorState & {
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
            midterm: values[0] ? Number(values[0]) : null,
            final: values[1] ? Number(values[1]) : null,
            note: note.trim(), published, revision: grade?.revision ?? 0,
        });
    };
    return (
        <FptCard className="mb-4">
            <Text className="mb-3 font-bold text-slate-900">{name}</Text>
            {error ? <FptErrorBanner message={error} /> : null}
            <FptInput label="Điểm giữa kỳ" value={midterm} onChangeText={setMidterm} keyboardType="decimal-pad" editable={!saving} />
            <FptInput label="Điểm cuối kỳ" value={final} onChangeText={setFinal} keyboardType="decimal-pad" editable={!saving} />
            <FptInput label="Nhận xét" value={note} onChangeText={setNote} maxLength={1000} multiline editable={!saving} />
            <View className="mb-4 flex-row items-center justify-between">
                <Text className="mr-3 flex-1 text-sm text-slate-800">Cho học viên xem kết quả</Text>
                <Switch accessibilityLabel="Cho học viên xem kết quả" value={published} onValueChange={setPublished} disabled={saving} />
            </View>
            <FptButton title="Lưu kết quả" loading={saving} onPress={submit} />
            <FptButton title="Đóng" variant="ghost" disabled={saving} onPress={cancel} />
        </FptCard>
    );
}

export function SessionEditor({ session, rooms, saving, cancel, save }: EditorState & {
    session: ClassSession;
    rooms: IRoom[];
    save: (change: SessionChange) => void;
}) {
    const [date, setDate] = useState(session.date);
    const [start, setStart] = useState(session.start_time);
    const [end, setEnd] = useState(session.end_time);
    const [room, setRoom] = useState(session.room);
    const [note, setNote] = useState(session.note);
    const [cancelled, setCancelled] = useState(session.cancelled);
    const valid = cancelled || (!!date && !!room && !!start && end > start);
    return (
        <FptCard className="mb-4">
            <Text className="mb-3 font-bold text-slate-900">Sửa buổi ngày {formatDateVi(session.original_date)}</Text>
            <View className="mb-4 flex-row items-center justify-between">
                <Text className="text-sm text-slate-800">Hủy buổi học</Text>
                <Switch accessibilityLabel="Hủy buổi học" value={cancelled} onValueChange={setCancelled} disabled={saving} />
            </View>
            {!cancelled ? <>
                <FptDatePicker label="Ngày học" value={date} onChange={setDate} disabled={saving} />
                <FptTimePicker label="Giờ bắt đầu" value={start} onChange={setStart} disabled={saving} />
                <FptTimePicker label="Giờ kết thúc" value={end} onChange={setEnd} disabled={saving} />
                <ManagerChoice label="Phòng học" value={room} onSelect={setRoom} disabled={saving}
                    options={rooms.map(item => ({ id: item.name, title: item.name }))} />
            </> : null}
            <FptInput label="Ghi chú cho lớp" value={note} onChangeText={setNote} maxLength={500} editable={!saving} />
            <FptButton title="Lưu thay đổi" loading={saving} disabled={!valid} onPress={() => save({
                date, start_time: start, end_time: end, room, cancelled, note, revision: session.revision,
            })} />
            <FptButton title="Đóng" variant="ghost" disabled={saving} onPress={cancel} />
        </FptCard>
    );
}
