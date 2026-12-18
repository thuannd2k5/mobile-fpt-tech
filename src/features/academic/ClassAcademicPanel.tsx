import { useCallback, useState } from 'react';
import { Text, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import {
    changeClassSession, fetchClassAcademicData, saveClassAttendance, saveClassGrade,
    type ClassAcademicData, type ClassSession,
} from '@/api/academic';
import { fetchAvailableRooms } from '@/api/manager';
import { workflowError } from '@/api/response';
import { FptButton, FptCard, FptEmptyState, FptLoading, formatDateVi } from '@/components/common';
import FptErrorBanner from '@/components/common/FptErrorBanner';
import { RoleSection, RoleTile } from '@/components/common/RoleScreen';
import type { IPortalEnrollment, IRoom } from '@/types/backend';
import { AttendanceEditor, attendanceLabels, GradeEditor, SessionEditor } from './AcademicEditors';
import { scheduleWeek, sessionDescription, todayInVietnam, weekOffsetFor, WeekSelector } from './ScheduleWeek';

export default function ClassAcademicPanel({ id, mode, learners = [], canManage = false, firstDate, lastDate, selectedDate }: {
    id: string;
    mode: 'teacher' | 'student' | 'manager';
    learners?: IPortalEnrollment[];
    canManage?: boolean;
    firstDate?: string;
    lastDate?: string;
    selectedDate?: string;
}) {
    const [offset, setOffset] = useState(() => {
        const today = todayInVietnam();
        if (selectedDate) return weekOffsetFor(selectedDate);
        return weekOffsetFor(firstDate && firstDate > today ? firstDate : lastDate && lastDate < today ? lastDate : today);
    });
    const [data, setData] = useState<ClassAcademicData>();
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [reload, setReload] = useState(0);
    const [saving, setSaving] = useState(false);
    const [activeSession, setActiveSession] = useState<ClassSession>();
    const [activeGrade, setActiveGrade] = useState<string>();
    const [section, setSection] = useState<'sessions' | 'grades'>('sessions');
    const [rooms, setRooms] = useState<IRoom[]>([]);
    const [feedback, setFeedback] = useState('');
    const eligible = learners.filter(item => item._id && ['STUDYING', 'COMPLETED'].includes(item.status || ''));

    useFocusEffect(useCallback(() => {
        let active = true;
        setLoading(true);
        setError('');
        void fetchClassAcademicData(id, scheduleWeek(offset)).then(
            result => { if (active) setData(result); },
            reason => { if (active) setError(workflowError(reason, 'Không tải được lịch và kết quả học tập.')); },
        ).finally(() => { if (active) setLoading(false); });
        return () => { active = false; };
    }, [id, offset, reload]));

    const mutate = async (action: () => Promise<unknown>, success: string) => {
        if (saving) return;
        setSaving(true);
        setError('');
        setFeedback('');
        try {
            await action();
            setActiveSession(undefined);
            setActiveGrade(undefined);
            setFeedback(success);
            setReload(value => value + 1);
        } catch (reason) {
            setError(workflowError(reason, 'Không lưu được thay đổi.'));
        } finally {
            setSaving(false);
        }
    };
    const openSession = async (session: ClassSession) => {
        setError('');
        setFeedback('');
        setActiveSession(session);
        if (mode !== 'manager') return;
        setRooms([]);
        setSaving(true);
        try {
            setRooms(await fetchAvailableRooms());
        } catch (reason) {
            setError(workflowError(reason, 'Không tải được danh sách phòng.'));
        } finally {
            setSaving(false);
        }
    };
    const showSection = (next: 'sessions' | 'grades') => {
        setSection(next);
        setActiveSession(undefined);
        setActiveGrade(undefined);
        setFeedback('');
    };
    const retry = () => {
        setActiveSession(undefined);
        setActiveGrade(undefined);
        setReload(value => value + 1);
    };
    const currentLearner = eligible.find(item => item._id === activeGrade);
    const grade = data?.grades.find(item => item.enrollment_id === activeGrade);

    return (
        <RoleSection title={mode === 'manager' ? 'Lịch từng buổi' : 'Buổi học và kết quả'}>
            {mode !== 'manager' ? (
                <View className="mb-3 flex-row gap-2">
                    <FptButton title="Lịch từng buổi" variant={section === 'sessions' ? 'secondary' : 'outline'} size="sm"
                        disabled={saving} onPress={() => showSection('sessions')} />
                    <FptButton title="Kết quả học tập" variant={section === 'grades' ? 'secondary' : 'outline'} size="sm"
                        disabled={saving} onPress={() => showSection('grades')} />
                </View>
            ) : null}
            {error ? <FptErrorBanner message={error} onRetry={saving ? undefined : retry} /> : null}
            {feedback ? <Text accessibilityRole="alert" className="mb-3 text-sm font-semibold text-green-700">{feedback}</Text> : null}
            {section === 'sessions' ? (
                <>
                    <WeekSelector offset={offset} disabled={loading || saving} onChange={value => {
                        setActiveSession(undefined);
                        setFeedback('');
                        setOffset(value);
                    }} />
                    {loading ? <FptLoading fullScreen={false} /> : data?.sessions.length ? data.sessions.map(session => {
                        const isActive = activeSession?.original_date === session.original_date;
                        const canEdit = mode === 'teacher'
                            ? !session.cancelled && session.date <= todayInVietnam() && eligible.length > 0
                            : mode === 'manager' && canManage && session.date >= todayInVietnam();
                        const mark = session.myAttendance ? attendanceLabels[session.myAttendance] : '';
                        return (
                            <View key={session.original_date}>
                                <RoleTile title={formatDateVi(session.date)} icon="calendar-outline"
                                    subtitle={[sessionDescription(session, false), mark, session.attendance?.length ? `Đã điểm danh ${session.attendance.length} học viên` : '']
                                        .filter(Boolean).join(' · ')}
                                    onPress={canEdit && !saving ? () => void openSession(session) : undefined} />
                                {isActive && mode === 'teacher' ? (
                                    <AttendanceEditor session={session} learners={eligible} saving={saving} cancel={() => setActiveSession(undefined)}
                                        save={entries => void mutate(
                                            () => saveClassAttendance(id, session.original_date, session.revision, entries),
                                            'Đã lưu điểm danh.',
                                        )} />
                                ) : null}
                                {isActive && mode === 'manager' ? (
                                    <SessionEditor session={session} rooms={rooms} saving={saving} cancel={() => setActiveSession(undefined)}
                                        save={change => void mutate(() => changeClassSession(id, session.original_date, change), 'Đã cập nhật buổi học.')} />
                                ) : null}
                            </View>
                        );
                    }) : !error ? <FptEmptyState title="Tuần này chưa có buổi học" icon="calendar-outline" /> : null}
                </>
            ) : loading ? <FptLoading fullScreen={false} /> : mode === 'teacher' ? (
                eligible.length ? eligible.map(item => {
                    const existing = data?.grades.find(record => record.enrollment_id === item._id);
                    return (
                        <View key={item._id}>
                            <RoleTile title={item.student_id?.name || 'Học viên'} icon="school-outline"
                                subtitle={existing ? existing.published ? 'Đã công bố' : 'Bản nháp' : 'Chưa nhập điểm'}
                                onPress={saving || !data ? undefined : () => { setActiveGrade(item._id); setFeedback(''); }} />
                            {currentLearner && item._id === currentLearner._id ? (
                                <GradeEditor grade={grade} name={currentLearner.student_id?.name || 'Học viên'}
                                    saving={saving} cancel={() => setActiveGrade(undefined)}
                                    save={draft => void mutate(() => saveClassGrade(id, currentLearner._id!, draft), 'Đã lưu kết quả.')} />
                            ) : null}
                        </View>
                    );
                }) : <FptEmptyState title="Chưa có học viên để nhập điểm" icon="school-outline" />
            ) : data?.grades.length ? (
                data.grades.map(item => (
                    <FptCard key={item.enrollment_id} className="mb-3">
                        <Text className="mb-2 font-bold text-slate-900">Giữa kỳ {item.midterm ?? '—'} · Cuối kỳ {item.final ?? '—'}</Text>
                        {item.note ? <Text className="text-sm leading-6 text-slate-700">{item.note}</Text> : null}
                    </FptCard>
                ))
            ) : !error ? <FptEmptyState title="Giảng viên chưa công bố kết quả" icon="school-outline" /> : null}
        </RoleSection>
    );
}
