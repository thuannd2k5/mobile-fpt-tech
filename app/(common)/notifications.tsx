import { useCallback, useState } from 'react';
import { Modal, Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import dayjs from 'dayjs';
import { FptButton, FptEmptyState, FptHeader, FptLoading, FptSegmentedControl } from '@/components/common';
import FptErrorBanner from '@/components/common/FptErrorBanner';
import { fetchNotifications, markNotificationRead, type InboxNotification } from '@/api/notifications';
import { workflowError } from '@/api/response';

function dayLabel(value?: string) {
    if (!value || !dayjs(value).isValid()) return 'Thông báo';
    const date = dayjs(value);
    if (date.isSame(dayjs(), 'day')) return 'Hôm nay';
    if (date.isSame(dayjs().subtract(1, 'day'), 'day')) return 'Hôm qua';
    return date.format('DD/MM/YYYY');
}

export default function NotificationsScreen() {
    const [items, setItems] = useState<InboxNotification[]>([]);
    const [page, setPage] = useState(0);
    const [pages, setPages] = useState(0);
    const [unread, setUnread] = useState(0);
    const [filter, setFilter] = useState<'all' | 'unread'>('all');
    const [selectedId, setSelectedId] = useState<string>();
    const [error, setError] = useState('');
    const [readError, setReadError] = useState('');
    const [busy, setBusy] = useState(true);
    const [marking, setMarking] = useState(false);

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

    const selected = items.find(item => item._id === selectedId);
    const close = () => { if (!marking) setSelectedId(undefined); };
    const read = async () => {
        if (!selected || selected.isRead || marking) return;
        setMarking(true);
        setReadError('');
        try {
            await markNotificationRead(selected._id);
            setItems(previous => previous.map(item => item._id === selected._id ? { ...item, isRead: true } : item));
            setUnread(count => Math.max(0, count - 1));
        } catch (reason) {
            setReadError(workflowError(reason, 'Không thể đánh dấu thông báo.'));
        } finally {
            setMarking(false);
        }
    };
    const visible = filter === 'all' ? items : items.filter(item => !item.isRead);

    return (
        <View className="flex-1 bg-fpt-grayBg">
            <FptHeader safeArea showBack title="Thông báo" />
            <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 36 }}
                refreshControl={<RefreshControl refreshing={busy} onRefresh={() => void load(1)} />}>
                <View className="w-full max-w-[640px] self-center">
                    <FptSegmentedControl value={filter} onChange={setFilter} options={[
                        { value: 'all', label: 'Tất cả' }, { value: 'unread', label: unread ? `Chưa đọc (${unread})` : 'Chưa đọc' },
                    ]} />
                    {error ? <FptErrorBanner message={error} onRetry={() => void load(1)} /> : null}
                    {!visible.length && busy ? <FptLoading fullScreen={false} /> : null}
                    {!visible.length && !busy && !error ? (
                        <FptEmptyState title={filter === 'unread' && unread ? 'Còn thông báo ở trang sau'
                            : filter === 'unread' ? 'Bạn đã đọc hết thông báo' : 'Chưa có thông báo'}
                            description={filter === 'unread' && unread ? 'Tải thêm để xem các thông báo chưa đọc.' : undefined}
                            icon="notifications-outline" />
                    ) : null}
                    {visible.map((item, index) => {
                        const day = dayLabel(item.createdAt);
                        const showDay = index === 0 || day !== dayLabel(visible[index - 1]?.createdAt);
                        return (
                            <View key={item._id}>
                                {showDay ? <Text accessibilityRole="header" className="mb-2 mt-2 text-sm font-bold text-slate-700">{day}</Text> : null}
                                <Pressable accessibilityRole="button" accessibilityLabel={item.isRead ? item.title : `${item.title} · Chưa đọc`}
                                    onPress={() => { setReadError(''); setSelectedId(item._id); }}
                                    className={`mb-2.5 min-h-[76px] flex-row items-start gap-3 rounded-2xl border p-3.5 ${item.isRead ? 'border-slate-200 bg-white' : 'border-blue-100 bg-blue-50'}`}>
                                    <View className={`h-10 w-10 items-center justify-center rounded-xl ${item.isRead ? 'bg-slate-100' : 'bg-white'}`}>
                                        <Ionicons name={item.isRead ? 'mail-open-outline' : 'mail-unread-outline'} size={20}
                                            color={item.isRead ? '#64748B' : '#0050B3'} />
                                    </View>
                                    <View className="min-w-0 flex-1">
                                        <Text className="text-sm font-bold leading-5 text-slate-900">{item.title}</Text>
                                        <Text className="mt-1 text-sm leading-5 text-slate-600" numberOfLines={2}>{item.content}</Text>
                                        {item.createdAt ? <Text className="mt-1.5 text-xs text-slate-500">{dayjs(item.createdAt).format('HH:mm')}</Text> : null}
                                    </View>
                                    {!item.isRead ? <View className="mt-1.5 h-2 w-2 rounded-full bg-fpt-blue" /> : null}
                                </Pressable>
                            </View>
                        );
                    })}
                    {page < pages ? <FptButton title="Tải thêm thông báo" variant="outline" loading={busy} onPress={() => void load(page + 1)} /> : null}
                </View>
            </ScrollView>
            {selected ? (
                <Modal animationType="slide" onRequestClose={close}>
                    <SafeAreaView edges={['bottom']} className="flex-1 bg-white" accessibilityViewIsModal>
                        <FptHeader safeArea showBack onBack={close} title="Chi tiết thông báo" />
                        <ScrollView className="flex-1 bg-fpt-grayBg" contentContainerStyle={{ padding: 16 }}>
                            <View className="w-full max-w-[640px] self-center rounded-3xl border border-slate-200 bg-white p-5">
                                <Text accessibilityRole="header" className="text-xl font-bold leading-7 text-slate-900">{selected.title}</Text>
                                {selected.createdAt ? <Text className="mt-2 text-xs text-slate-500">{dayjs(selected.createdAt).format('HH:mm · DD/MM/YYYY')}</Text> : null}
                                <Text selectable className="mt-4 text-base leading-7 text-slate-700">{selected.content}</Text>
                            </View>
                            {readError ? <FptErrorBanner message={readError} /> : null}
                        </ScrollView>
                        {!selected.isRead ? (
                            <View className="border-t border-slate-200 px-4 py-3">
                                <FptButton className="w-full max-w-[640px] self-center" title="Đánh dấu đã đọc" variant="secondary" loading={marking} onPress={() => void read()} />
                            </View>
                        ) : null}
                    </SafeAreaView>
                </Modal>
            ) : null}
        </View>
    );
}
