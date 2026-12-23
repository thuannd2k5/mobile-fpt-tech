import { useCallback, useState } from 'react';
import { ScrollView, Switch, Text, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { fetchPolicies, PolicyArticle, PolicyDraft, savePolicy } from '@/api/policies';
import { workflowError } from '@/api/response';
import { FptButton, FptCard, FptEmptyState, FptHeader, FptInput, FptLoading } from '@/components/common';
import FptErrorBanner from '@/components/common/FptErrorBanner';

const blank: PolicyDraft = { title: '', section: '', body: '', published: false };

export default function AdminPoliciesScreen() {
    const router = useRouter();
    const [rows, setRows] = useState<PolicyArticle[]>([]);
    const [editing, setEditing] = useState<PolicyDraft>();
    const [id, setId] = useState<string>();
    const [busy, setBusy] = useState(false);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const load = useCallback(async () => {
        setLoading(true); setError('');
        try { setRows(await fetchPolicies()); }
        catch (err) { setError(workflowError(err, 'Không thể tải quy chế.')); }
        finally { setLoading(false); }
    }, []);
    useFocusEffect(useCallback(() => { void load(); }, [load]));
    const edit = (item?: PolicyArticle) => {
        setId(item?._id);
        setEditing(item ? { title: item.title, section: item.section, body: item.body, published: item.published } : blank);
    };
    const update = (patch: Partial<PolicyDraft>) => setEditing(current => current ? { ...current, ...patch } : current);
    async function save() {
        if (busy || !editing) return;
        setBusy(true); setError('');
        try {
            await savePolicy(editing, id);
            setEditing(undefined);
            await load();
        } catch (err) { setError(workflowError(err, 'Không thể lưu quy chế.')); }
        finally { setBusy(false); }
    }

    return <View className="flex-1 bg-fpt-grayBg">
        <FptHeader title="Quy chế đào tạo" showBack onBack={() => { if (!busy) router.back(); }} />
        <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 36 }} keyboardShouldPersistTaps="handled">
            {error ? <FptErrorBanner message={error} onRetry={editing ? undefined : load} /> : null}
            {editing ? <FptCard>
                <FptInput label="Tên tài liệu" value={editing.title} onChangeText={title => update({ title })} maxLength={120} editable={!busy} />
                <FptInput label="Điều hoặc mục" value={editing.section} onChangeText={section => update({ section })} maxLength={120} editable={!busy} />
                <FptInput label="Nội dung trích từ quy chế" value={editing.body} onChangeText={body => update({ body })} maxLength={6000} multiline editable={!busy} />
                <View className="mb-4 flex-row items-center justify-between">
                    <Text className="text-sm font-semibold text-slate-700">Đang áp dụng</Text>
                    <Switch accessibilityLabel="Đang áp dụng" value={editing.published} disabled={busy} onValueChange={published => update({ published })} />
                </View>
                <FptButton title="Lưu mục quy chế" loading={busy}
                    disabled={!editing.title.trim() || !editing.section.trim() || !editing.body.trim()} onPress={() => void save()} />
                <FptButton title="Quay lại danh sách" variant="ghost" disabled={busy} onPress={() => setEditing(undefined)} />
            </FptCard> : <>
                <FptButton title="Thêm mục quy chế" className="mb-4" onPress={() => edit()} />
                {loading ? <FptLoading fullScreen={false} /> : rows.map(row => <FptCard key={row._id} className="mb-3" onPress={() => edit(row)}>
                    <Text className="font-bold text-slate-900">{row.title} · {row.section}</Text>
                    <Text className="mt-1 text-sm text-slate-600">{row.published ? 'Đang áp dụng' : 'Bản nháp hoặc đã ngừng áp dụng'}</Text>
                </FptCard>)}
                {!loading && !error && !rows.length ? <FptCard>
                    <FptEmptyState title="Chưa có mục quy chế" description="AI chỉ tra cứu các mục đang áp dụng. Hãy kiểm tra nội dung trước khi công bố." />
                    <FptButton title="Dùng mẫu giữ chỗ 24 giờ" variant="outline" onPress={() => {
                        setId(undefined);
                        setEditing({
                            title: 'Đăng ký lớp học',
                            section: 'Giữ chỗ trong danh sách chờ',
                            body: 'Khi lớp có chỗ, học viên trong danh sách chờ nhận được thông báo giữ chỗ. Học viên cần mở mục Danh sách chờ và xác nhận trong vòng 24 giờ kể từ khi được giữ chỗ.',
                            published: false,
                        });
                    }} />
                </FptCard> : null}
            </>}
        </ScrollView>
    </View>;
}
