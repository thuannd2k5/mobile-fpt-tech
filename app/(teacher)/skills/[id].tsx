import { useCallback, useState } from 'react';
import { Text } from 'react-native';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { fetchSkillRoster, saveSkill, SkillDraft, SkillRoster, skillLabels } from '@/api/skills';
import { workflowError } from '@/api/response';
import { FptButton, FptCard, FptEmptyState, FptInput, FptLoading, FptSegmentedControl } from '@/components/common';
import FptErrorBanner from '@/components/common/FptErrorBanner';
import { RoleScreen, RoleSection } from '@/components/common/RoleScreen';
import { ManagerChoice } from '@/features/manager/ManagerChoice';

const blank: SkillDraft = { topic: '', level: 'ACHIEVED', evidence: '' };

export default function TeacherSkillsScreen() {
    const { id } = useLocalSearchParams<{ id: string }>();
    const router = useRouter();
    const [data, setData] = useState<SkillRoster>();
    const [student, setStudent] = useState('');
    const [draft, setDraft] = useState<SkillDraft>(blank);
    const [loading, setLoading] = useState(true);
    const [busy, setBusy] = useState(false);
    const [notice, setNotice] = useState('');
    const [error, setError] = useState('');

    const load = useCallback(async () => {
        setLoading(true); setError('');
        try { setData(await fetchSkillRoster(id)); }
        catch (err) { setError(workflowError(err, 'Không tải được hồ sơ năng lực của lớp.')); }
        finally { setLoading(false); }
    }, [id]);
    useFocusEffect(useCallback(() => { void load(); }, [load]));
    const update = (patch: Partial<SkillDraft>) => setDraft(current => ({ ...current, ...patch }));

    async function save() {
        if (!student || busy) return;
        setBusy(true); setError(''); setNotice('');
        try {
            await saveSkill(id, student, draft);
            setNotice('Đã lưu minh chứng.');
            setDraft(blank);
            await load();
        } catch (err) { setError(workflowError(err, 'Không lưu được minh chứng.')); }
        finally { setBusy(false); }
    }

    return <RoleScreen eyebrow="Giảng viên" title="Minh chứng năng lực">
        <FptButton title="Quay lại" variant="ghost" className="mb-3" onPress={() => router.back()} disabled={busy} />
        {error ? <FptErrorBanner message={error} onRetry={load} /> : null}
        {notice ? <Text accessibilityRole="alert" className="mb-3 text-sm text-emerald-700">{notice}</Text> : null}
        {loading ? <FptLoading fullScreen={false} /> : !data?.learners.length ? <FptEmptyState title="Chưa có học viên đủ điều kiện" /> : <>
            <ManagerChoice label="Học viên" value={student} disabled={busy}
                options={data.learners.flatMap(item => item.student_id?._id ? [{ id: item.student_id._id, title: item.student_id.name || 'Học viên' }] : [])}
                onSelect={(value) => { setStudent(value); setDraft(blank); setNotice(''); }} />
            {student ? <>
                <FptCard className="mb-4">
                    <FptInput label="Kỹ năng" value={draft.topic} onChangeText={topic => update({ topic })} maxLength={100} editable={!busy} />
                    <FptSegmentedControl value={draft.level} onChange={level => update({ level })} options={[
                        { value: 'PRACTICING', label: 'Rèn luyện' }, { value: 'ACHIEVED', label: 'Đạt' }, { value: 'ADVANCED', label: 'Thành thạo' },
                    ]} />
                    <FptInput label="Minh chứng từ bài làm hoặc nhận xét" value={draft.evidence} onChangeText={evidence => update({ evidence })} maxLength={1000} multiline editable={!busy} />
                    <FptButton title="Lưu minh chứng" loading={busy} disabled={!draft.topic.trim() || !draft.evidence.trim()} onPress={() => void save()} />
                </FptCard>
                <RoleSection title="Minh chứng đã ghi nhận">
                    {data.evidence.filter(row => row.student_id === student).map(row => <FptCard key={row._id} className="mb-3"
                        onPress={() => setDraft({ topic: row.topic, level: row.level, evidence: row.evidence })}>
                        <Text className="font-bold text-slate-900">{row.topic} · {skillLabels[row.level]}</Text>
                        <Text className="mt-1 text-sm text-slate-700">{row.evidence}</Text>
                    </FptCard>)}
                </RoleSection>
            </> : null}
        </>}
    </RoleScreen>;
}
