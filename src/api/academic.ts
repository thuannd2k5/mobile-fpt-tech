import axios from './axios-customize';
import { responseData } from './response';
import type { IBackendRes } from '@/types/backend';

export type AttendanceStatus = 'PRESENT' | 'ABSENT' | 'LATE' | 'EXCUSED';
export type AttendanceEntry = { enrollment_id: string; status: AttendanceStatus };
export type ScheduleRange = { from: string; to: string };
export type ClassSession = {
    original_date: string;
    date: string;
    start_time: string;
    end_time: string;
    room: string;
    cancelled: boolean;
    note: string;
    revision: number;
    attendance?: AttendanceEntry[];
    myAttendance?: AttendanceStatus;
};
export type ScheduledClass = ClassSession & { class_id: string; class_name: string };
export type GradeDraft = { midterm: number | null; final: number | null; note: string; published: boolean; revision: number };
export type Grade = GradeDraft & { enrollment_id: string };
export type ClassAcademicData = { sessions: ClassSession[]; grades: Grade[] };
export type SessionChange = Pick<ClassSession, 'date' | 'start_time' | 'end_time' | 'room' | 'cancelled' | 'note' | 'revision'>;
export type MakeupOption = Pick<ClassSession, 'date' | 'start_time' | 'end_time' | 'room'> & {
    conflicts: number;
    teacher_available: boolean;
};

export const fetchMySchedule = async (params: ScheduleRange) =>
    responseData(await axios.get<unknown, IBackendRes<ScheduledClass[]>>('/academic/my-schedule', { params }));

export const fetchClassAcademicData = async (id: string, params: ScheduleRange) =>
    responseData(await axios.get<unknown, IBackendRes<ClassAcademicData>>(`/academic/classes/${id}`, { params }));

export const changeClassSession = async (id: string, date: string, change: SessionChange) =>
    responseData(await axios.patch<unknown, IBackendRes<ClassSession>>(`/academic/classes/${id}/sessions/${date}`, change));

export const fetchMakeupOptions = async (id: string, date: string, params: ScheduleRange) =>
    responseData(await axios.get<unknown, IBackendRes<MakeupOption[]>>(`/academic/classes/${id}/sessions/${date}/makeup-options`, { params }));

export const saveClassAttendance = async (id: string, date: string, revision: number, entries: AttendanceEntry[]) =>
    responseData(await axios.patch<unknown, IBackendRes<ClassSession>>(`/academic/classes/${id}/sessions/${date}/attendance`, { revision, entries }));

export const saveClassGrade = async (id: string, enrollmentId: string, grade: GradeDraft) =>
    responseData(await axios.patch<unknown, IBackendRes<Grade>>(`/academic/classes/${id}/grades/${enrollmentId}`, grade));
