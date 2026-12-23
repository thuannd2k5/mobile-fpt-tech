import { useCallback, useState } from 'react';
import { Text } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import dayjs from 'dayjs';
import { createWeekPlan, fetchWeekPlan, markStudyTask, WeekPlan } from '@/api/studyPlans';
import { workflowError } from '@/api/response';
import { FptButton, FptCard, FptEmptyState, FptLoading } from '@/components/common';
import FptErrorBanner from '@/components/common/FptErrorBanner';
import { RoleScreen } from '@/components/common/RoleScreen';

export default function StudyPlanScreen() {
    const router = useRouter();
    const [data, setData] = useState<WeekPlan>();
    const [loading, setLoading] = useState(true);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');

    const load = useCallback(async () => {
        setLoading(true); setError('');
        try { setData(await fetchWeekPlan()); }
        catch (err) { setError(workflowError(err, 'Không tải được kế hoạch ôn tập.')); }
        finally { setLoading(false); }
    }, []);
    useFocusEffect(useCallback(() => { void load(); }, [load]));

    async function change(request: () => Promise<WeekPlan>) {
        if (busy) return;
        setBusy(true); setError('');
        try { setData(await request()); }
        catch (err) { setError(workflowError(err, 'Không thể cập nhật kế hoạch ôn tập.')); }
        finally { setBusy(false); }
    }

    const tasks = data?.plan?.tasks || [];
    const progress = tasks.filter(task => task.done).length;
    return <RoleScreen eyebrow="Học viên" title="Kế hoạch ôn tập">
        <FptButton title="Quay lại" variant="ghost" className="mb-3" onPress={() => router.back()} disabled={busy} />
        {error ? <FptErrorBanner message={error} onRetry={load} /> : null}
        {loading ? <FptLoading fullScreen={false} /> : data?.plan ? <>
            <FptCard className="mb-4">
                <Text className="font-bold text-slate-900">Tuần {dayjs(data.week).format('DD/MM')}–{dayjs(data.week).add(6, 'day').format('DD/MM/YYYY')}</Text>
                <Text className="mt-1 text-sm text-slate-700">{progress}/{tasks.length} buổi đã hoàn thành</Text>
                <Text className="mt-1 text-xs text-slate-500">{data.plan.source === 'ai' ? 'Hoạt động ôn tập do AI gợi ý từ kết quả của bạn' : 'Hoạt động mẫu từ kết quả học tập của bạn'}</Text>
            </FptCard>
            {data.plan.source === 'template' && progress < tasks.length ? (
                <FptButton title="Thử lại AI cho các buổi chưa hoàn thành" variant="outline"
                    className="mb-3" loading={busy} onPress={() => void change(createWeekPlan)} />
            ) : null}
            {tasks.map((task, index) => <FptCard key={task.day} className="mb-3">
                <Text className="text-xs font-semibold text-fpt-blue">Buổi {index + 1} · {task.minutes} phút</Text>
                <Text className="mt-1 text-base font-bold text-slate-900">{task.topic}</Text>
                <Text className="mt-2 text-sm text-slate-600">{task.reason}</Text>
                <Text className="mb-3 mt-2 text-sm leading-6 text-slate-900">{task.activity}</Text>
                <FptButton title={task.done ? 'Đã hoàn thành · Đánh dấu lại' : 'Đánh dấu hoàn thành'}
                    variant={task.done ? 'ghost' : 'outline'} disabled={busy}
                    onPress={() => void change(() => markStudyTask(index, { week: data.week, done: !task.done }))} />
            </FptCard>)}
        </> : !error ? <>
            <FptEmptyState title={data?.insufficient ? 'Chưa đủ dữ liệu học tập' : 'Chưa có kế hoạch tuần này'}
                description={data?.insufficient ? 'Kế hoạch sẽ dựa trên bài kiểm tra đã nộp, kỹ năng cần rèn luyện hoặc kết quả giảng viên đã công bố.' :
                    'Tạo các buổi ôn tập dựa trên kết quả học tập của bạn.'} />
            <FptButton title="Tạo kế hoạch ôn tập" loading={busy} onPress={() => void change(createWeekPlan)} />
        </> : null}
    </RoleScreen>;
}
