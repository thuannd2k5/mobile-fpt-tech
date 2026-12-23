import { useCallback, useState } from 'react';
import { Keyboard, Pressable, Text } from 'react-native';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { fetchQuiz, fetchQuizzes, generateQuiz, Question, QuizDetail, QuizDraft, QuizSummary, saveQuiz, submitQuiz } from '@/api/quizzes';
import { workflowError } from '@/api/response';
import { FptButton, FptCard, FptEmptyState, FptInput, FptLoading } from '@/components/common';
import FptErrorBanner from '@/components/common/FptErrorBanner';
import { RoleScreen } from '@/components/common/RoleScreen';
import { useAppSelector } from '@/redux/hooks';
import { getPortalRole } from '@/types/portal';
import { confirmAction } from '@/utils/confirmAction';

const emptyQuestion = (): Question => ({ prompt: '', topic: '', choices: ['', '', '', ''], answer: 0, explanation: '', quote: '' });

export default function ClassQuizzesScreen() {
    const router = useRouter();
    const { id: classId, quizId } = useLocalSearchParams<{ id: string; quizId?: string }>();
    const teacher = useAppSelector(state => getPortalRole(state.account.user.role.name) === 'TEACHER');
    const directId = teacher ? undefined : quizId;
    const [items, setItems] = useState<QuizSummary[]>([]);
    const [detail, setDetail] = useState<QuizDetail>();
    const [draft, setDraft] = useState<QuizDraft>();
    const [answers, setAnswers] = useState<Record<number, number>>({});
    const [loading, setLoading] = useState(true);
    const [busy, setBusy] = useState(false);
    const [generating, setGenerating] = useState(false);
    const materialLength = draft?.material.trim().replace(/\s+/g, ' ').length ?? 0;
    const ready = !!draft?.title.trim() && materialLength >= 30;
    const [error, setError] = useState('');

    const load = useCallback(async () => {
        setLoading(true); setError('');
        try {
            if (directId) setDetail(await fetchQuiz(classId, directId));
            else setItems(await fetchQuizzes(classId));
        }
        catch (err) { setError(workflowError(err, 'Không thể tải bài kiểm tra.')); }
        finally { setLoading(false); }
    }, [classId, directId]);
    useFocusEffect(useCallback(() => { void load(); }, [load]));

    async function run(action: () => Promise<void>) {
        if (busy) return;
        setBusy(true); setError('');
        try { await action(); }
        catch (err) { setError(workflowError(err, 'Không thể xử lý bài kiểm tra.')); }
        finally { setBusy(false); }
    }

    const open = (id: string) => run(async () => {
        const next = await fetchQuiz(classId, id);
        setDetail(next);
        setAnswers({});
        setDraft(teacher && !next.published ? {
            title: next.title, material: next.material || '', questions: next.questions as Question[], revision: next.revision,
        } : undefined);
    });
    function goBack() {
        if (directId) { router.back(); return; }
        if (detail || draft) { setDraft(undefined); setDetail(undefined); setError(''); }
        else router.back();
    }
    function patchDraft(patch: Partial<QuizDraft>) { setDraft(current => current ? { ...current, ...patch } : current); }
    function patchQuestion(index: number, patch: Partial<Question>) {
        setDraft(current => current ? { ...current, questions: current.questions.map((row, at) => at === index ? { ...row, ...patch } : row) } : current);
    }
    const save = (published: boolean) => {
        if (!draft) return;
        void run(async () => {
            const row = await saveQuiz(classId, draft, published, detail?._id);
            setDetail(published ? await fetchQuiz(classId, row._id) : row);
            setDraft(published ? undefined : { ...draft, revision: row.revision });
            await load();
        });
    };
    return <RoleScreen eyebrow={teacher ? 'Giảng viên' : 'Học viên'} title={detail?.title || (draft ? 'Soạn bài kiểm tra' : 'Bài kiểm tra của lớp')}>
        <FptButton title="Quay lại" variant="ghost" className="mb-3" disabled={busy} onPress={goBack} />
        {error ? <FptErrorBanner message={error} onRetry={directId ? load : undefined} /> : null}
        {draft ? <>
            <FptCard className="mb-3">
                <FptInput label="Tên bài kiểm tra" value={draft.title} onChangeText={title => patchDraft({ title })} maxLength={120} editable={!busy} />
                <FptInput label="Nội dung bài giảng" value={draft.material} onChangeText={material => patchDraft({ material })}
                    placeholder="Nhập hoặc dán bài giảng (ít nhất 30 ký tự)"
                    style={{ height: 112, textAlignVertical: 'top' }} scrollEnabled maxLength={8000} multiline editable={!busy} />
                <Text className="mb-3 text-sm text-slate-700" accessibilityLiveRegion="polite">
                    {!draft.title.trim() ? 'Nhập tên bài kiểm tra. ' : ''}
                    {materialLength < 30 ? `Bài giảng cần thêm ${30 - materialLength} ký tự.` :
                        generating ? 'AI đang soạn câu hỏi…' : `Bài giảng có ${materialLength} ký tự.`}
                </Text>
                <FptButton title="Tạo câu hỏi bằng AI" variant="secondary" disabled={busy || !ready}
                    style={!ready ? { backgroundColor: '#475569', borderColor: '#475569' } : undefined}
                    textClassName={!ready ? 'text-white font-semibold' : ''}
                    loading={generating}
                    onPress={() => {
                        Keyboard.dismiss();
                        const action = () => void run(async () => {
                            setGenerating(true);
                            try {
                                patchDraft({ questions: await generateQuiz(classId, { title: draft.title, material: draft.material }) });
                            } finally { setGenerating(false); }
                        });
                        if (draft.questions.length) confirmAction('Tạo lại câu hỏi', 'Thao tác này sẽ thay các câu hiện tại trong bản nháp.', 'Tạo lại', action);
                        else action();
                    }} />
            </FptCard>
            {draft.questions.map((row, index) => <FptCard className="mb-3" key={index}>
                <Text className="mb-3 font-bold text-slate-900">Câu {index + 1}</Text>
                <FptInput label="Câu hỏi" value={row.prompt} onChangeText={prompt => patchQuestion(index, { prompt })} maxLength={280} multiline editable={!busy} />
                <FptInput label="Chủ đề" value={row.topic} onChangeText={topic => patchQuestion(index, { topic })} maxLength={80} editable={!busy} />
                {row.choices.map((choice, option) => <FptInput key={option} label={`Lựa chọn ${option + 1}`} value={choice} maxLength={200}
                    onChangeText={value => patchQuestion(index, { choices: row.choices.map((text, at) => at === option ? value : text) })} editable={!busy} />)}
                <FptInput label="Số thứ tự đáp án đúng (1–4)" value={row.answer >= 0 ? String(row.answer + 1) : ''} maxLength={1}
                    keyboardType="number-pad" onChangeText={value => patchQuestion(index, { answer: /^[1-4]$/.test(value) ? Number(value) - 1 : -1 })} editable={!busy} />
                <FptInput label="Giải thích đáp án" value={row.explanation} onChangeText={explanation => patchQuestion(index, { explanation })} editable={!busy} multiline maxLength={500} />
                <FptInput label="Trích đoạn nguyên văn" value={row.quote} onChangeText={quote => patchQuestion(index, { quote })} editable={!busy} multiline maxLength={400} />
                <FptButton title="Bỏ câu này" variant="ghost" disabled={busy} onPress={() => patchDraft({ questions: draft.questions.filter((_, at) => at !== index) })} />
            </FptCard>)}
            <FptButton title="Thêm câu hỏi" variant="outline" className="mb-3" disabled={busy || draft.questions.length >= 10}
                onPress={() => patchDraft({ questions: [...draft.questions, emptyQuestion()] })} />
            <FptButton title="Lưu bản nháp" variant="outline" className="mb-3" disabled={busy || !draft.questions.length} onPress={() => save(false)} />
            <FptButton title="Công bố cho học viên" disabled={busy || !draft.questions.length} onPress={() => confirmAction(
                'Công bố bài kiểm tra', 'Học viên sẽ được làm bài. Kiểm tra lại nội dung và đáp án trước khi công bố.', 'Công bố', () => save(true), false,
            )} />
        </> : detail ? <>
            {detail.attempt ? <FptCard className="mb-4">
                <Text className="text-xl font-bold text-fpt-blue">Kết quả {detail.attempt.score}%</Text>
                <Text className="mt-1 text-sm text-slate-700">Đúng {detail.attempt.correct.filter(Boolean).length}/{detail.questions.length} câu</Text>
                {detail.attempt.correct.includes(false) ? <FptButton title="Kế hoạch ôn tập với AI" variant="outline" className="mt-3"
                    onPress={() => router.push('/(student)/study-plan')} /> : null}
            </FptCard> : !teacher ? <Text className="mb-3 font-semibold text-fpt-blue">Đã chọn {Object.keys(answers).length}/{detail.questions.length} câu · Chỉ nộp một lần</Text> : null}
            {teacher && detail.results ? <Text className="mb-3 text-sm text-slate-700">{detail.results.attempts} học viên đã nộp bài</Text> : null}
            {detail.questions.map((row, index) => <FptCard className="mb-3" key={index}>
                <Text className="text-xs font-semibold text-slate-500">Câu {index + 1} · {row.topic}</Text>
                <Text className="mb-3 mt-1 font-bold text-slate-900">{row.prompt}</Text>
                {row.choices.map((choice, option) => {
                    const marked = (detail.attempt?.answers[index] ?? answers[index]) === option;
                    const right = row.answer === option;
                    return <Pressable key={option} accessibilityRole="radio" accessibilityState={{ checked: marked }}
                        disabled={teacher || !!detail.attempt || busy} onPress={() => setAnswers(current => ({ ...current, [index]: option }))}
                        className={`mb-2 rounded-xl border p-3 ${right ? 'border-green-300 bg-green-50' : marked ? 'border-fpt-orange bg-orange-50' : 'border-slate-200 bg-white'}`}>
                        <Text className="text-sm text-slate-800">{'ABCD'[option]}. {choice}{marked ? ' · Bạn chọn' : ''}{right ? ' · Đáp án đúng' : ''}</Text>
                    </Pressable>;
                })}
                {row.explanation ? <Text className="mt-1 text-sm text-slate-700">{row.explanation}</Text> : null}
                {row.quote ? <Text className="mt-1 text-xs text-slate-500">Bài giảng · {row.quote}</Text> : null}
                {teacher && detail.results ? <Text className="mt-1 text-xs text-slate-600">{detail.results.errors[index]} lượt trả lời sai</Text> : null}
            </FptCard>)}
            {!teacher && !detail.attempt ? <FptButton title={Object.keys(answers).length === detail.questions.length ? 'Nộp bài' : `Còn ${detail.questions.length - Object.keys(answers).length} câu chưa chọn`} loading={busy} disabled={Object.keys(answers).length !== detail.questions.length}
                onPress={() => confirmAction('Nộp bài kiểm tra', 'Bạn sẽ xem được điểm và lời giải sau khi nộp.', 'Nộp bài', () => void run(async () => {
                    const attempt = await submitQuiz(classId, detail._id, detail.questions.map((_, index) => answers[index]));
                    setDetail({ ...detail, attempt });
                    if (!directId) setDetail(await fetchQuiz(classId, detail._id));
                    await load();
                }), false)} /> : null}
        </> : <>
            {teacher ? <FptButton title="Soạn bài kiểm tra" className="mb-3" disabled={busy}
                onPress={() => setDraft({ title: '', material: '', questions: [], revision: 0 })} /> : null}
            {loading ? <FptLoading fullScreen={false} /> : items.map(row => <FptCard className="mb-3" key={row._id} onPress={() => void open(row._id)}>
                <Text className="font-bold text-slate-900">{row.title}</Text>
                <Text className="mt-1 text-xs text-slate-600">{teacher ? row.published ? 'Đã công bố' : 'Bản nháp' :
                    row.score === undefined ? 'Chưa làm' : `Đã nộp · ${row.score}%`}</Text>
            </FptCard>)}
            {!directId && !loading && !error && !items.length ? <FptEmptyState title="Chưa có bài kiểm tra" /> : null}
        </>}
    </RoleScreen>;
}
