import { useCallback, useState } from 'react';
import { Linking, Text } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import * as Clipboard from 'expo-clipboard';
import { fetchMySkills, shareMySkills, skillLabels, SkillProfile } from '@/api/skills';
import { workflowError } from '@/api/response';
import { FptButton, FptCard, FptEmptyState, FptLoading } from '@/components/common';
import FptErrorBanner from '@/components/common/FptErrorBanner';
import { RoleScreen } from '@/components/common/RoleScreen';
import { BACKEND_URL } from '@/config/env';
import { confirmAction } from '@/utils/confirmAction';

export default function MySkillsScreen() {
    const router = useRouter();
    const [profile, setProfile] = useState<SkillProfile>();
    const [loading, setLoading] = useState(true);
    const [busy, setBusy] = useState(false);
    const [notice, setNotice] = useState('');
    const [error, setError] = useState('');
    const url = profile?.share ? `${BACKEND_URL.replace(/\/$/, '')}/skills/shared/${profile.share}` : '';

    const load = useCallback(async () => {
        setLoading(true); setError('');
        try { setProfile(await fetchMySkills()); }
        catch (err) { setError(workflowError(err, 'Không thể tải hồ sơ năng lực.')); }
        finally { setLoading(false); }
    }, []);
    useFocusEffect(useCallback(() => { void load(); }, [load]));

    async function toggle(enabled: boolean) {
        if (busy) return;
        setBusy(true); setError(''); setNotice('');
        try {
            const result = await shareMySkills(enabled);
            setProfile(current => current ? { ...current, share: result.token } : current);
            setNotice(enabled ? 'Đã bật liên kết chia sẻ.' : 'Đã thu hồi liên kết.');
        } catch (err) { setError(workflowError(err, 'Không thể cập nhật liên kết.')); }
        finally { setBusy(false); }
    }

    return <RoleScreen eyebrow="Học viên" title="Hồ sơ năng lực">
        <FptButton title="Quay lại" variant="ghost" className="mb-3" onPress={() => router.back()} />
        {error ? <FptErrorBanner message={error} onRetry={load} /> : null}
        {notice ? <Text accessibilityRole="alert" className="mb-3 text-sm text-emerald-700">{notice}</Text> : null}
        {loading ? <FptLoading fullScreen={false} /> : <>
            {profile ? <FptCard className="mb-4">
                <Text className="mb-3 text-sm text-slate-700">Liên kết chia sẻ hiển thị tên và minh chứng của các kỹ năng đã đạt.</Text>
                {url ? <>
                    <FptButton title="Mở hồ sơ chia sẻ" className="mb-2" onPress={() => void Linking.openURL(url).catch(err => setError(workflowError(err, 'Không mở được hồ sơ.')))} />
                    <FptButton title="Sao chép liên kết" variant="outline" className="mb-2" onPress={() => void Clipboard.setStringAsync(url)
                        .then(() => setNotice('Đã sao chép liên kết.')).catch(() => setError('Không thể sao chép liên kết.'))} />
                    <FptButton title="Thu hồi liên kết" variant="ghost" loading={busy} onPress={() => void toggle(false)} />
                </> : <FptButton title="Bật liên kết chia sẻ" variant="outline" loading={busy}
                    disabled={!profile.skills.some(row => row.level !== 'PRACTICING')} onPress={() => confirmAction(
                        'Chia sẻ hồ sơ năng lực', 'Người có liên kết có thể xem tên và minh chứng các kỹ năng đã đạt.', 'Bật chia sẻ', () => void toggle(true), false,
                    )} />}
            </FptCard> : null}
            {profile?.skills.map(row => <FptCard key={row._id} className="mb-3">
                <Text className="font-bold text-slate-900">{row.topic} · {skillLabels[row.level]}</Text>
                <Text className="mt-1 text-xs text-slate-500">{row.class_id?.class_name || 'Lớp học'}</Text>
                <Text className="mt-2 text-sm text-slate-700">{row.evidence}</Text>
            </FptCard>)}
            {!error && !profile?.skills.length ? <FptEmptyState title="Chưa có minh chứng năng lực" /> : null}
        </>}
    </RoleScreen>;
}
