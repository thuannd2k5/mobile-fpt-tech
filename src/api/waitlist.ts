import axios from './axios-customize';
import { responseData } from './response';
import type { IBackendRes, IClassroom } from '@/types/backend';

export type CourseSeat = IClassroom & { available_seats: number | null };
export type WaitlistEntry = {
    _id: string;
    class_id?: Pick<IClassroom, '_id' | 'class_name' | 'start_date' | 'start_time'>;
    status: 'WAITING' | 'OFFERED' | 'ACCEPTED' | 'EXPIRED' | 'CANCELLED';
    expires_at?: string;
};
export type WaitlistSummary = { _id: string; class_name: string; waiting: number; offered: number };

export const fetchCourseSeats = (id: string) =>
    axios.get<unknown, IBackendRes<CourseSeat[]>>(`/enrollments/course/${encodeURIComponent(id)}/seats`).then(responseData);
export const fetchMyWaitlist = () =>
    axios.get<unknown, IBackendRes<WaitlistEntry[]>>('/enrollments/waitlist/me').then(responseData);
export const fetchWaitlistOverview = () =>
    axios.get<unknown, IBackendRes<WaitlistSummary[]>>('/enrollments/waitlist/overview').then(responseData);
export const joinWaitlist = (id: string) =>
    axios.post<unknown, IBackendRes<WaitlistEntry>>(`/enrollments/waitlist/classes/${encodeURIComponent(id)}`).then(responseData);
export const acceptSeatOffer = (id: string) =>
    axios.post<unknown, IBackendRes<{ _id: string }>>(`/enrollments/waitlist/${encodeURIComponent(id)}/accept`).then(responseData);
export const leaveWaitlist = (id: string) =>
    axios.delete<unknown, IBackendRes<WaitlistEntry>>(`/enrollments/waitlist/${encodeURIComponent(id)}`).then(responseData);
