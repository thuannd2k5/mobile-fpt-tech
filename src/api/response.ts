import type { IBackendRes } from '@/types/backend';

export function responseData<T>(response: IBackendRes<T>): T {
    if (response.data == null || Number(response.statusCode) >= 400) {
        throw new Error(response.message || 'Không nhận được dữ liệu từ hệ thống.');
    }
    return response.data;
}

export function workflowError(error: unknown, fallback: string) {
    const source = error as { message?: unknown; response?: { data?: { message?: unknown } } } | null;
    const message = source?.response?.data?.message ?? source?.message;
    return Array.isArray(message) ? message.join('\n') : typeof message === 'string' && message ? message : fallback;
}
