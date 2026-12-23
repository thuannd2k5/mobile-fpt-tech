import { useState } from 'react';
import { PromptExamples } from '@/components/common/LearningAssistant';
import { Text } from 'react-native';
import { useRouter } from 'expo-router';
import { askPolicy, PolicyAnswer } from '@/api/policies';
import { workflowError } from '@/api/response';
import { FptButton, FptCard, FptInput } from '@/components/common';
import FptErrorBanner from '@/components/common/FptErrorBanner';
import { RoleScreen, RoleSection } from '@/components/common/RoleScreen';

export default function PolicyHelpScreen() {
    const router = useRouter();
    const [question, setQuestion] = useState('');
    const [asked, setAsked] = useState('');
    const [result, setResult] = useState<PolicyAnswer>();
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(false);

    async function ask() {
        if (busy || !question.trim()) return;
        setBusy(true); setResult(undefined); setError('');
        try {
            const text = question.trim();
            setAsked(text);
            setResult(await askPolicy(text));
        } catch (err) { setError(workflowError(err, 'Không thể tra cứu quy chế.')); }
        finally { setBusy(false); }
    }

    return <RoleScreen title="Hỏi đáp quy chế" eyebrow="Trợ lý AI" subtitle="Câu trả lời dựa trên quy chế đã công bố và kèm trích dẫn.">
        <FptButton title="Quay lại" variant="ghost" className="mb-3" onPress={() => router.back()} />
        <FptCard className="mb-4">
            <FptInput label="Câu hỏi của bạn" maxLength={350} multiline value={question} onChangeText={setQuestion}
                placeholder="Ví dụ: Em có thể chuyển lớp sau khi đóng học phí không?" editable={!busy} />
            {!question && !busy ? <PromptExamples examples={[
                'Em được giữ chỗ trong danh sách chờ bao lâu?',
                'Em có thể chuyển lớp sau khi đóng học phí không?',
            ]} onChoose={setQuestion} /> : null}
            <FptButton title="Tra cứu quy chế" loading={busy} disabled={!question.trim()} onPress={() => void ask()} />
        </FptCard>
        {error ? <FptErrorBanner message={error} /> : null}
        {result ? <>
            <FptCard className="mb-4">
                <Text className="text-sm font-bold text-slate-900">{asked}</Text>
                <Text className="mt-2 text-sm leading-6 text-slate-700">{result.answer ||
                    (result.source === 'empty' ? 'Chưa có quy chế nào được công bố. Bạn có thể gửi câu hỏi cho tư vấn viên.'
                        : result.source === 'sources' ? 'AI tạm thời không khả dụng. Bạn có thể đọc các mục liên quan bên dưới.' : 'Chưa có đủ căn cứ trong quy chế để trả lời câu hỏi này.')}</Text>
            </FptCard>
            {result.sources.length ? <RoleSection title={result.source === 'ai' ? 'Nguồn trích dẫn' : 'Mục quy chế liên quan'}>
                {result.sources.map((source, index) => <FptCard key={`${source.id}/${index}`} className="mb-3">
                    <Text className="font-bold text-slate-900">{source.title} · {source.section}</Text>
                    <Text selectable className="mt-2 text-sm leading-6 text-slate-700">{source.quote}</Text>
                </FptCard>)}
            </RoleSection> : null}
            <FptButton title="Hỏi tư vấn viên" variant="outline" onPress={() => router.push({
                pathname: '/(common)/consultations',
                params: { course: 'Quy chế đào tạo', context: asked, contextLabel: 'Câu hỏi quy chế' },
            })} />
        </> : null}
    </RoleScreen>;
}
