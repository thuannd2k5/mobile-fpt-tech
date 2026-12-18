import { useCallback, useEffect, useState } from 'react';
import { FlatList, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { callFetchContacts, callOpenConversation } from '@/api';
import { FptButton, FptCard, FptEmptyState, FptHeader, FptLoading } from '@/components/common';
import FptErrorBanner from '@/components/common/FptErrorBanner';
import { accountingError } from '@/api/accountant';

type ContactPage = Awaited<ReturnType<typeof callFetchContacts>>;

export default function NewChatScreen() {
    const router = useRouter();
    const [page, setPage] = useState(1);
    const [data, setData] = useState<ContactPage>();
    const [loading, setLoading] = useState(true);
    const [opening, setOpening] = useState('');
    const [error, setError] = useState('');

    const load = useCallback(async () => {
        setLoading(true);
        setError('');
        try { setData(await callFetchContacts(page)); }
        catch (err) { setError(accountingError(err)); }
        finally { setLoading(false); }
    }, [page]);
    useEffect(() => { void load(); }, [load]);

    async function open(id: string) {
        if (opening) return;
        setOpening(id);
        setError('');
        try {
            const conversation = await callOpenConversation(id);
            if (!conversation._id) throw new Error('Không thể mở cuộc trò chuyện.');
            router.replace({ pathname: '/(common)/chat-room/[id]', params: { id: conversation._id } });
        } catch (err) { setError(accountingError(err)); }
        finally { setOpening(''); }
    }

    return <View className="flex-1 bg-fpt-grayBg">
        <FptHeader safeArea showBack title="Soạn tin nhắn" subtitle="Chọn người nhận" />
        {error ? <FptErrorBanner message={error} onRetry={load} /> : null}
        {loading ? <FptLoading /> : <FlatList
            data={data?.result || []}
            keyExtractor={(item) => item._id}
            contentContainerStyle={{ padding: 16 }}
            ListEmptyComponent={error ? undefined : <FptEmptyState title="Chưa có người nhận khả dụng" />}
            renderItem={({ item }) => <FptCard className="mb-3">
                <Text className="text-base font-semibold text-slate-900">{item.name}</Text>
                <Text className="mb-2 mt-1 text-xs text-slate-500">{[item.role?.name, item.email].filter(Boolean).join(' · ')}</Text>
                <FptButton title="Nhắn tin" size="sm" variant="outline" loading={opening === item._id}
                    disabled={!!opening} onPress={() => void open(item._id)} />
            </FptCard>}
            ListFooterComponent={(data?.meta.pages ?? 0) > 1 ? <View className="flex-row items-center justify-between">
                <FptButton title="Trước" variant="outline" size="sm" disabled={page <= 1 || !!opening} onPress={() => setPage(page - 1)} />
                <Text className="text-xs text-slate-600">Trang {page}/{data?.meta.pages}</Text>
                <FptButton title="Sau" variant="outline" size="sm" disabled={page >= (data?.meta.pages ?? 0) || !!opening} onPress={() => setPage(page + 1)} />
            </View> : undefined}
        />}
    </View>;
}
