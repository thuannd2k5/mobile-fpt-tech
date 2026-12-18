import { useCallback, useState } from 'react';
import { RefreshControl, ScrollView, Text, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { FptButton, FptCard, FptEmptyState, FptHeader, FptLoading, formatDateVi } from '@/components/common';
import FptErrorBanner from '@/components/common/FptErrorBanner';
import { fetchNotifications, InboxNotification, markNotificationRead } from '@/api/notifications';
import { workflowError } from '@/api/response';

export default function NotificationsScreen() {
    const [items, setItems] = useState<InboxNotification[]>([]);
    const [page, setPage] = useState(0);
    const [pages, setPages] = useState(0);
    const [unread, setUnread] = useState(0);
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(true);
    const [marking, setMarking] = useState<string>();

    const load = useCallback(async (current: number) => {
        setBusy(true);
        setError('');
        try {
            const next = await fetchNotifications(current);
            setItems(previous => current === 1 ? next.result : [
                ...previous, ...next.result.filter(item => !previous.some(existing => existing._id === item._id)),
            ]);
            setPage(next.meta.current);
            setPages(next.meta.pages);
            setUnread(next.unread);
        } catch (reason) {
            setError(workflowError(reason, 'Không thể tải thông báo.'));
        } finally {
            setBusy(false);
        }
    }, []);
    useFocusEffect(useCallback(() => { void load(1); }, [load]));

    const read = async (id: string) => {
        setMarking(id);
        setError('');
        try {
            await markNotificationRead(id);
            setItems(previous => previous.map(item => item._id === id ? { ...item, isRead: true } : item));
            setUnread(count => Math.max(0, count - 1));
        } catch (reason) {
            setError(workflowError(reason, 'Không thể đánh dấu thông báo.'));
        } finally {
            setMarking(undefined);
        }
    };

    return (
        <View className="flex-1 bg-fpt-grayBg">
            <FptHeader safeArea showBack title="Thông báo" subtitle={unread ? `${unread} thông báo chưa đọc` : undefined} />
            <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 36 }}
                refreshControl={<RefreshControl refreshing={busy} onRefresh={() => void load(1)} />}>
                {error ? <FptErrorBanner message={error} onRetry={() => void load(1)} /> : null}
                {!items.length && busy ? <FptLoading fullScreen={false} /> : null}
                {!items.length && !busy && !error ? <FptEmptyState title="Chưa có thông báo" icon="notifications-outline" /> : null}
                {items.map(item => (
                    <FptCard key={item._id} className="mb-3">
                        <Text className="text-base font-bold text-slate-900">{item.title}</Text>
                        <Text className="mt-2 text-sm leading-6 text-slate-700">{item.content}</Text>
                        {item.createdAt ? <Text className="mt-2 text-xs text-slate-500">{formatDateVi(item.createdAt)}</Text> : null}
                        {!item.isRead ? <FptButton className="mt-3" title="Đánh dấu đã đọc" size="sm" variant="outline"
                            loading={marking === item._id} disabled={!!marking || busy} onPress={() => void read(item._id)} /> : null}
                    </FptCard>
                ))}
                {page < pages ? <FptButton title="Xem thêm" variant="outline" loading={busy} disabled={!!marking} onPress={() => void load(page + 1)} /> : null}
            </ScrollView>
        </View>
    );
}
