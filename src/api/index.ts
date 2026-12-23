import axios from './axios-customize';
import { responseData } from './response';
import {
    IAccount,
    IBackendRes,
    IClassroom,
    IClassroomWithDetails,
    IConversation,
    ICourse,
    IEnrollment,
    IGetAccount,
    IInvoice,
    ILead,
    IMessage,
    IModelPaginate,
    IPayment,
    IPortalEnrollment,
    IPortalInvoice,
    IPortalPayment,
    IPermission,
    IRole,
    IRoom,
    IUser,
    IUserSummary,
} from '@/types/backend';

const list = <T>(resource: string, query = '') =>
    axios.get<any, IBackendRes<IModelPaginate<T>>>(`/${resource}${query ? `?${query}` : ''}`);

const findById = <T>(resource: string, id: string) =>
    axios.get<any, IBackendRes<T>>(`/${resource}/${id}`);

const create = <T>(resource: string, payload: unknown) =>
    axios.post<any, IBackendRes<T>>(`/${resource}`, payload);

const update = <T>(resource: string, id: string, payload: unknown) =>
    axios.patch<any, IBackendRes<T>>(`/${resource}/${id}`, payload);

const remove = <T>(resource: string, id: string) =>
    axios.delete<any, IBackendRes<T>>(`/${resource}/${id}`);

// --- AUTH APIS ---
export const callLogin = (username: string, password: string) =>
    axios.post<any, IBackendRes<IAccount>>('/auth/login', { username, password });

export const callRegister = (
    name: string,
    email: string,
    password: string,
    age: number,
    gender: string,
    address: string,
    teacher?: { subject: string; experience_years: number },
) =>
    axios.post<any, IBackendRes<IUser>>('/auth/register', {
        name,
        email,
        password,
        age,
        gender,
        address,
        ...teacher,
    });

export const callFetchAccount = () =>
    axios.get<any, IBackendRes<IGetAccount>>('/auth/account');

export const callRefreshToken = () =>
    axios.get<any, IBackendRes<{ access_token: string }>>('/auth/refresh');

export const callLogout = () =>
    axios.post<any, IBackendRes<string>>('/auth/logout', undefined, { timeout: 3000 });

export const callUpdateMyProfile = (value: {
    name?: string;
    currentPassword?: string;
    newPassword?: string;
}) => axios.patch<any, IBackendRes<IUser>>('/users/me', value);

// --- COURSES APIS ---
export const callFetchCourse = (query = '') => list<ICourse>('courses', query);
export const callFetchCourseById = (id: string) => findById<ICourse>('courses', id);

// --- CLASSROOMS APIS ---
export const callFetchClassroom = (query = '') => list<IClassroom>('classrooms', query);
export const callFetchClassroomById = (id: string) => findById<IClassroom>('classrooms', id);
export const callFetchOpenClassroomsForCourse = (courseId: string) =>
    axios.get<any, IBackendRes<IClassroom[]>>(`/classrooms/course/${courseId}/open`);
export const callFetchMyTeachingClassrooms = () =>
    axios.get<unknown, IBackendRes<IClassroomWithDetails[]>>('/classrooms/teaching').then(responseData);

// --- ENROLLMENTS APIS ---
export const callFetchMyEnrollments = () =>
    axios.get<any, IBackendRes<IPortalEnrollment[]>>('/enrollments/me');
export const callRegisterForCourse = (value: { student_id: string; class_id: string }) =>
    axios.post<any, IBackendRes<IEnrollment>>('/enrollments/register', value);
export const callCancelMyEnrollment = (id: string) =>
    axios.patch<any, IBackendRes<{ matchedCount: number; modifiedCount: number }>>(
        `/enrollments/me/${id}/cancel`
    );
export const callFetchMyStudents = () =>
    axios.get<any, IBackendRes<IPortalEnrollment[]>>('/enrollments/teacher/students');

// --- INVOICES & PAYMENTS APIS ---
export const callFetchMyInvoices = () =>
    axios.get<any, IBackendRes<IPortalInvoice[]>>('/invoices/me');
export const callFetchInvoiceById = (id: string) => findById<IInvoice>('invoices', id);
export const callFetchMyPayments = () =>
    axios.get<any, IBackendRes<IPortalPayment[]>>('/payments/me');
export const callRequestPayment = (value: {
    invoice_id: string;
    payment_method: 'BANK_TRANSFER' | 'CASH';
    amount: number;
}) => axios.post<unknown, IBackendRes<IPayment>>('/payments/request', value).then(responseData);

export const requestPasswordReset = (email: string) =>
    axios.post<unknown, IBackendRes<{ accepted: true }>>('/auth/forgot-password', { email }).then(responseData);

export const resetPassword = (email: string, code: string, password: string) =>
    axios.post<unknown, IBackendRes<{ changed: true }>>('/auth/reset-password', { email, code, password }).then(responseData);

// --- BACKOFFICE APIs ---
// These resources mirror the modules available under `/admin` in the web portal.
export const callFetchUsers = (query = '') => list<IUser>('users', query);
export const callFetchRoles = (query = '') => list<IRole>('roles', query);
export const callFetchPermissions = (query = '') => list<IPermission>('permissions', query);
export const callCreatePermission = (value: {
    name: string;
    path: string;
    method: string;
    module: string;
}) => create<IPermission>('permissions', value);
export const callFetchEnrollments = (query = '') => list<IEnrollment>('enrollments', query);
export const callFetchInvoices = (query = '') => list<IInvoice>('invoices', query);
export const callFetchPayments = (query = '') => list<IPayment>('payments', query);
export const callFetchLeads = (query = '') => list<ILead>('leads', query);
export const callFetchRooms = (query = '') => list<IRoom>('rooms', query);
export const callFetchAvailableRooms = (
    startTime?: string,
    endTime?: string,
    excludeClassId?: string,
    daysOfWeek?: string[],
    startDate?: string,
    endDate?: string,
) => {
    const params = new URLSearchParams();
    if (startTime?.trim()) params.set('start_time', startTime.trim());
    if (endTime?.trim()) params.set('end_time', endTime.trim());
    if (excludeClassId?.trim()) params.set('excludeClassId', excludeClassId.trim());
    if (daysOfWeek?.length) params.set('days_of_week', daysOfWeek.join(','));
    if (startDate?.trim()) params.set('start_date', startDate.trim());
    if (endDate?.trim()) params.set('end_date', endDate.trim());
    const qs = params.toString();
    return axios.get<any, IBackendRes<IRoom[]>>(
        qs ? `/rooms/available?${qs}` : '/rooms/available',
    );
};
export const callCreateRoom = (value: { name: string; isAvailable?: boolean }) =>
    create<IRoom>('rooms', value);
export const callUpdateRoom = (id: string, value: { name?: string; isAvailable?: boolean }) =>
    update<IRoom>('rooms', id, value);
export const callDeleteRoom = (id: string) =>
    axios.delete<any, IBackendRes<any>>('/rooms/' + id);

// --- LEADS APIS (CONSULTANT) ---
export const callCreateLead = (value: {
    full_name: string;
    phone: string;
    email: string;
    course_name: string;
    note?: string;
}) => axios.post<any, IBackendRes<ILead>>('/leads', value);
export const callFetchLeadsForConsultants = () =>
    axios.get<any, IBackendRes<ILead[]>>('/leads/consultant-inbox');

type LeadInput = Pick<ILead, 'full_name' | 'phone' | 'email' | 'course_name' | 'note' | 'preferred_class_id'>;
export const callCreateMyLead = (value: LeadInput) =>
    axios.post<unknown, IBackendRes<ILead>>('/leads/mine', value).then(responseData);
export const callFetchMyLeads = () =>
    axios.get<unknown, IBackendRes<ILead[]>>('/leads/mine').then(responseData);
export const callCreateStaffLead = (value: LeadInput) =>
    axios.post<unknown, IBackendRes<ILead>>('/leads/staff', value).then(responseData);
export const callClaimLead = (id: string) =>
    axios.post<unknown, IBackendRes<ILead>>(`/leads/${id}/claim`).then(responseData);
export const callEnrollLead = (id: string, classId: string) =>
    axios.post<unknown, IBackendRes<{ enrollment_id: string }>>(`/leads/${id}/enroll`, { class_id: classId }).then(responseData);
export const callUpdateLead = (id: string, value: Partial<ILead>) =>
    // Backend identifies the lead from `_id` in the body, not the URL parameter.
    update<ILead>('leads', id, { ...value, _id: id });

// --- CONVERSATIONS & MESSAGES APIS ---
export const callFetchMyConversations = () =>
    axios.get<any, IBackendRes<IConversation[]>>('/conversations/my-conversations');
export const callFetchContacts = (page = 1, search = '') =>
    list<IUserSummary & { _id: string; role?: { name: string } }>(
        'users/contacts', `current=${page}&pageSize=25&search=${encodeURIComponent(search)}`,
    ).then(responseData);
export const callOpenConversation = (participant_id: string) =>
    create<IConversation>('conversations', { participant_id, type: 'DIRECT' }).then(responseData);
export const callFetchMessage = (query = '') => list<IMessage>('messages', query);
export const callCreateMessage = (value: { conversation_id: string; content: string }) =>
    create<IMessage>('messages', value);
