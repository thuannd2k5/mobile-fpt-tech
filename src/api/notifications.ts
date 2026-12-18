import axios from './axios-customize';
import { responseData } from './response';
import type { IBackendRes, IModelPaginate } from '@/types/backend';

export type InboxNotification = {
    _id: string;
    title: string;
    content: string;
    isRead?: boolean;
    createdAt?: string;
};

type Inbox = IModelPaginate<InboxNotification> & { unread: number };

export const fetchNotifications = async (current: number) =>
    responseData(await axios.get<unknown, IBackendRes<Inbox>>('/notifications/me', { params: { current } }));

export const markNotificationRead = async (id: string) =>
    responseData(await axios.patch<unknown, IBackendRes<{ isRead: true }>>(`/notifications/me/${id}/read`));

export const sendTuitionReminder = async (recipient: string, content: string) =>
    responseData(await axios.post<unknown, IBackendRes<InboxNotification>>('/notifications', {
        title: 'Nhắc nộp học phí', content, receiver_id: recipient, type: 'IN_APP',
    }));
