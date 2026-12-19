import axios from './axios-customize';
import { responseData } from './response';
import type { IBackendRes, IUserSummary } from '@/types/backend';
import type { CourseSeat } from './waitlist';

type TransferStatus = 'PENDING' | 'FINANCE_REVIEW' | 'APPROVED' | 'REJECTED' | 'CANCELLED';
export type ClassTransfer = {
    _id: string;
    student_id?: IUserSummary;
    from_class?: { class_name?: string };
    to_class?: { class_name?: string };
    reason: string;
    status: TransferStatus;
    old_fee?: number;
    new_fee?: number;
    paid?: number;
    review_note?: string;
};

export const fetchClassTransfers = () =>
    axios.get<unknown, IBackendRes<ClassTransfer[]>>('/class-transfers').then(responseData);
export const fetchTransferOptions = (enrollmentId: string) =>
    axios.get<unknown, IBackendRes<CourseSeat[]>>(`/class-transfers/enrollments/${enrollmentId}/options`).then(responseData);
export const requestClassTransfer = (input: { enrollment_id: string; to_class: string; reason: string }) =>
    axios.post<unknown, IBackendRes<ClassTransfer>>('/class-transfers', input).then(responseData);
export const cancelClassTransfer = (id: string) =>
    axios.delete<unknown, IBackendRes<ClassTransfer>>(`/class-transfers/${id}`).then(responseData);
export const reviewClassTransfer = (id: string, step: 'manager' | 'finance', decision: 'approve' | 'reject') =>
    axios.patch<unknown, IBackendRes<ClassTransfer>>(`/class-transfers/${id}/${step}`, { decision }).then(responseData);
