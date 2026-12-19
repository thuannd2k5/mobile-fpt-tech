import { useCallback, useState, type ReactNode } from 'react';
import { Text, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import {
    changeClassSession, fetchClassAcademicData, saveClassAttendance, saveClassGrade,
    type ClassAcademicData, type ClassSession, type Grade,
} from '@/api/academic';
import { fetchAvailableRooms } from '@/api/manager';
import { workflowError } from '@/api/response';
import { FptEmptyState, FptLoading, FptSegmentedControl } from '@/components/common';
import FptErrorBanner from '@/components/common/FptErrorBanner';
import { RoleTile } from '@/components/common/RoleScreen';
import type { IPortalEnrollment, IRoom } from '@/types/backend';
import { AttendanceEditor, attendanceLabels, GradeEditor, SessionEditor } from './AcademicEditors';
import { scheduleDayLabel, scheduleWeek, SessionCard, todayInVietnam, weekOffsetFor, WeekSelector } from './ScheduleWeek';

type Section = 'sessions' | 'grades' | 'roster';

export default function ClassAcademicPanel({ id, mode, learners = [], canManage = false, firstDate, lastDate, selectedDate, roster }: {
    id: string;
    mode: 'teacher' | 'student' | 'manager';
    learners?: IPortalEnrollment[];
    canManage?: boolean;
    firstDate?: string;
    lastDate?: string;
    selectedDate?: string;
    roster?: ReactNode;
}) {
    const [offset, setOffset] = useState(() => {
        const today = todayInVietnam();
        if (selectedDate) return weekOffsetFor(selectedDate);
        return weekOffsetFor(firstDate && firstDate > today ? firstDate : lastDate && lastDate < today ? lastDate : today);
    });
    const [data, setData] = useState<ClassAcademicData>();
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState('');
    const [reload, setReload] = useState(0);
    const [saving, setSaving] = useState(false);
    const [editorError, setEditorError] = useState('');
    const [activeSession, setActiveSession] = useState<ClassSession>();
    const [activeGrade, setActiveGrade] = useState<string>();
    const [section, setSection] = useState<Section>('sessions');
    const [rooms, setRooms] = useState<IRoom[]>([]);
    const [loadingRooms, setLoadingRooms] = useState(false);
    const [roomError, setRoomError] = useState('');
    const [feedback, setFeedback] = useState('');
    const eligible = learners.filter(item => item._id && ['STUDYING', 'COMPLETED'].includes(item.status || ''));
    const today = todayInVietnam();

    useFocusEffect(useCallback(() => {
        let active = true;
        setLoading(true);
        setLoadError('');
        void fetchClassAcademicData(id, scheduleWeek(offset)).then(
            result => { if (active) setData(result); },
            reason => { if (active) setLoadError(workflowError(reason, 'Không tải được lịch và kết quả học tập.')); },
        ).finally(() => { if (active) setLoading(false); });
        return () => { active = false; };
    }, [id, offset, reload]));

    const closeEditor = () => {
        setActiveSession(undefined);
        setActiveGrade(undefined);
        setEditorError('');
    };
    const mutate = async (action: () => Promise<unknown>, success: string) => {
        if (saving) return;
        setSaving(true);
        setEditorError('');
        try {
            await action();
            closeEditor();
            setFeedback(success);
            setReload(value => value + 1);
        } catch (reason) {
            setEditorError(workflowError(reason, 'Không lưu được thay đổi.'));
        } finally {
            setSaving(false);
        }
    };
    const openSession = async (session: ClassSession) => {
        setEditorError('');
        setRoomError('');
        setFeedback('');
        setActiveSession(session);
        if (mode !== 'manager') return;
        setLoadingRooms(true);
        try {
            setRooms(await fetchAvailableRooms());
        } catch (reason) {
            setRoomError(workflowError(reason, 'Không tải được danh sách phòng.'));
        } finally {
            setLoadingRooms(false);
        }
    };
    const currentLearner = eligible.find(item => item._id === activeGrade);
    const grade = data?.grades.find(item => item.enrollment_id === activeGrade);
    const options: { value: Section; label: string }[] = [
        { value: 'sessions', label: 'Buổi học' },
        { value: 'grades', label: mode === 'teacher' ? 'Bảng điểm' : 'Kết quả' },
        ...(roster ? [{ value: 'roster' as const, label: 'Học viên' }] : []),
    ];
    const retry = () => setReload(value => value + 1);

    return (
        <View className="mb-5">
            {mode === 'manager' ? <Text accessibilityRole="header" className="mb-3 text-lg font-bold text-slate-900">Lịch từng buổi</Text>
                : <FptSegmentedControl options={options} value={section} onChange={next => { setSection(next); setFeedback(''); }} />}
            {section !== 'roster' && loadError ? <FptErrorBanner message={loadError} onRetry={retry} /> : null}
            {feedback ? (
                <View className="mb-3 flex-row items-center gap-2 rounded-xl bg-green-50 px-3 py-2.5" accessibilityRole="alert">
                    <Ionicons name="checkmark-circle-outline" size={19} color="#166534" />
                    <Text className="flex-1 text-sm font-semibold text-green-800">{feedback}</Text>
                </View>
            ) : null}
            {section === 'sessions' ? (
                <>
                    <WeekSelector offset={offset} disabled={loading} onChange={value => { setFeedback(''); setOffset(value); }} />
                    {loading ? <FptLoading fullScreen={false} /> : !loadError && data?.sessions.length ? data.sessions.map(session => {
                        const canEdit = mode === 'teacher'
                            ? !session.cancelled && session.date <= today && eligible.length > 0
                            : mode === 'manager' && canManage && (session.cancelled || session.date >= today);
                        const marked = session.attendance?.length ?? 0;
                        const detail = session.myAttendance ? `Điểm danh: ${attendanceLabels[session.myAttendance]}`
                            : mode === 'teacher' && marked ? `Đã điểm danh ${marked} học viên` : undefined;
                        return (
                            <SessionCard key={session.original_date} title={scheduleDayLabel(session.date)} session={session} detail={detail}
                                action={canEdit ? { label: mode === 'teacher' ? 'Điểm danh' : 'Điều chỉnh', onPress: () => void openSession(session) } : undefined} />
                        );
                    }) : !loadError ? <FptEmptyState title="Không có buổi học" description="Chưa có lịch trong tuần đang xem." icon="calendar-outline" /> : null}
                </>
            ) : section === 'roster' ? roster : loading ? <FptLoading fullScreen={false} /> : loadError ? null : mode === 'teacher' ? (
                eligible.length ? eligible.map(item => {
                    const existing = data?.grades.find(record => record.enrollment_id === item._id);
                    const scores = existing && (existing.midterm !== null || existing.final !== null)
                        ? `Giữa kỳ ${existing.midterm ?? '—'}  ·  Cuối kỳ ${existing.final ?? '—'}` : '';
                    const status = existing ? existing.published ? 'Đã công bố' : 'Bản nháp' : 'Chưa nhập điểm';
                    return (
                        <RoleTile key={item._id} title={item.student_id?.name || 'Học viên'} icon="person-outline"
                            subtitle={[status, scores].filter(Boolean).join('\n')}
                            onPress={() => { setActiveGrade(item._id); setEditorError(''); setFeedback(''); }} />
                    );
                }) : <FptEmptyState title="Chưa có học viên để nhập điểm" icon="school-outline" />
            ) : data?.grades.length ? data.grades.map(item => <PublishedGrade key={item.enrollment_id} grade={item} />)
                : <FptEmptyState title="Giảng viên chưa công bố kết quả" icon="school-outline" />}
            {activeSession && mode === 'teacher' ? (
                <AttendanceEditor session={activeSession} learners={eligible} saving={saving} error={editorError} cancel={closeEditor}
                    save={entries => void mutate(() => saveClassAttendance(id, activeSession.original_date, activeSession.revision, entries), 'Đã lưu điểm danh.')} />
            ) : null}
            {activeSession && mode === 'manager' ? (
                <SessionEditor classId={id} session={activeSession} rooms={rooms} loadingRooms={loadingRooms} saving={saving} error={editorError || roomError}
                    cancel={closeEditor} save={change => void mutate(() => changeClassSession(id, activeSession.original_date, change), 'Đã cập nhật buổi học.')} />
            ) : null}
            {currentLearner ? (
                <GradeEditor grade={grade} name={currentLearner.student_id?.name || 'Học viên'} saving={saving} error={editorError} cancel={closeEditor}
                    save={draft => void mutate(() => saveClassGrade(id, currentLearner._id!, draft), 'Đã lưu kết quả.')} />
            ) : null}
        </View>
    );
}

function PublishedGrade({ grade }: { grade: Grade }) {
    return (
        <View className="mb-3 rounded-3xl border border-slate-200 bg-white p-4">
            <View className="flex-row gap-3">
                <Score label="Giữa kỳ" value={grade.midterm} />
                <Score label="Cuối kỳ" value={grade.final} />
            </View>
            {grade.note ? (
                <View className="mt-4 border-t border-slate-100 pt-3">
                    <Text className="text-sm font-semibold text-slate-900">Nhận xét của giảng viên</Text>
                    <Text className="mt-1 text-sm leading-6 text-slate-600">{grade.note}</Text>
                </View>
            ) : null}
        </View>
    );
}

function Score({ label, value }: { label: string; value: number | null }) {
    return (
        <View className="flex-1 rounded-2xl bg-blue-50 px-3 py-4">
            <Text className="mb-1 text-xs font-semibold text-slate-600">{label}</Text>
            <Text className="text-2xl font-bold text-fpt-blue">{value ?? '—'}
                {value !== null ? <Text className="text-xs font-medium text-slate-600"> / 10</Text> : null}
            </Text>
        </View>
    );
}
