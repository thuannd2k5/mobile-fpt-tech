import { useEffect, useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { FlatList, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { callFetchContacts, callOpenConversation } from '@/api';
import { FptButton, FptCard, FptEmptyState, FptHeader, FptInput, FptLoading } from '@/components/common';
import { getRoleLabel } from '@/types/portal';
import FptErrorBanner from '@/components/common/FptErrorBanner';
import { accountingError } from '@/api/accountant';

type ContactPage = Awaited<ReturnType<typeof callFetchContacts>>;

export default function NewChatScreen() {
    const router = useRouter();
    const [page, setPage] = useState(1);
    const [search, setSearch] = useState('');
    const [retry, setRetry] = useState(0);
    const [data, setData] = useState<ContactPage>();
    const [loading, setLoading] = useState(true);
    const [opening, setOpening] = useState('');
    const [error, setError] = useState('');

    useEffect(() => {
        let active = true;
        const timer = setTimeout(async () => {
            try {
                const contacts = await callFetchContacts(page, search.trim());
                if (active) setData(contacts);
            } catch (err) {
                if (active) setError(accountingError(err));
            } finally {
                if (active) setLoading(false);
            }
        }, search.trim() ? 300 : 0);
        return () => { active = false; clearTimeout(timer); };
    }, [page, search, retry]);

    function changePage(next: number) {
        setLoading(true);
        setError('');
        setData(undefined);
        setPage(next);
    }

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
        <View className="px-4 pt-4">
            <FptInput placeholder="Tìm theo tên hoặc email" value={search}
                icon={<Ionicons name="search-outline" size={20} color="#64748B" />}
                autoCapitalize="none" autoCorrect={false} maxLength={100} editable={!opening}
                returnKeyType="search" clearButtonMode="while-editing"
                onChangeText={text => {
                    if (text === search) return;
                    setSearch(text);
                    changePage(1);
                }} />
        </View>
        {error ? <FptErrorBanner message={error} onRetry={() => { changePage(page); setRetry(n => n + 1); }} /> : null}
        {loading ? <FptLoading /> : <FlatList
            keyboardShouldPersistTaps="handled"
            data={data?.result || []}
            keyExtractor={(item) => item._id}
            contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 32 }}
            ListEmptyComponent={error ? undefined : <FptEmptyState title={search.trim() ? 'Không tìm thấy người nhận' : 'Chưa có người nhận khả dụng'} />}
            renderItem={({ item }) => <FptCard className="mb-3">
                <Text className="text-base font-semibold text-slate-900">{item.name}</Text>
                <Text className="mb-2 mt-1 text-xs text-slate-500">{[getRoleLabel(item.role?.name), item.email].filter(Boolean).join(' · ')}</Text>
                <FptButton title="Nhắn tin" size="sm" variant="outline" loading={opening === item._id}
                    disabled={!!opening} onPress={() => void open(item._id)} />
            </FptCard>}
            ListFooterComponent={(data?.meta.pages ?? 0) > 1 ? <View className="flex-row items-center justify-between">
                <FptButton title="Trước" variant="outline" size="sm" disabled={page <= 1 || !!opening} onPress={() => changePage(page - 1)} />
                <Text className="text-xs text-slate-600">Trang {page}/{data?.meta.pages}</Text>
                <FptButton title="Sau" variant="outline" size="sm" disabled={page >= (data?.meta.pages ?? 0) || !!opening} onPress={() => changePage(page + 1)} />
            </View> : undefined}
        />}
    </View>;
}
