import { useState } from 'react';
import { PromptExamples } from '@/components/common/LearningAssistant';
import { Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { CourseAdviceRow, CourseCriteria, findCourseAdvice } from '@/api/courseAdvice';
import { workflowError } from '@/api/response';
import { FptButton, FptCard, FptEmptyState, FptInput, formatWeekdaysLabel } from '@/components/common';
import FptErrorBanner from '@/components/common/FptErrorBanner';
import { FptTimePicker } from '@/components/common/FptTimePicker';
import { FptWeekdayPicker } from '@/components/common/FptWeekdayPicker';
import { RoleScreen } from '@/components/common/RoleScreen';
import { useAppSelector } from '@/redux/hooks';
import { canRegisterForCourse, getPortalRole } from '@/types/portal';

const amount = (value: number) => `${value.toLocaleString('vi-VN')} ₫`;

function criteriaLabel(criteria: CourseCriteria) {
    return [
        criteria.topic,
        criteria.days?.length ? formatWeekdaysLabel(criteria.days) : '',
        criteria.earliest ? `Từ ${criteria.earliest}` : '',
        criteria.latest ? `Đến ${criteria.latest}` : '',
        criteria.maxFee !== undefined ? `Tối đa ${amount(criteria.maxFee)}` : '',
    ].filter(Boolean).join(' · ');
}

export default function CourseAdviceScreen() {
    const router = useRouter();
    const role = useAppSelector((state) => state.account.user.role.name);
    const [query, setQuery] = useState('');
    const [topic, setTopic] = useState('');
    const [days, setDays] = useState<string[]>([]);
    const [earliest, setEarliest] = useState('');
    const [latest, setLatest] = useState('');
    const [fee, setFee] = useState('');
    const [manual, setManual] = useState(false);
    const [hint, setHint] = useState('');
    const [criteria, setCriteria] = useState<CourseCriteria>();
    const [rows, setRows] = useState<CourseAdviceRow[]>([]);
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    async function search(useAi: boolean) {
        if (loading) return;
        setError('');
        setHint('');
        setCriteria(undefined);
        setRows([]);
        if (useAi && !query.trim()) { setError('Nhập nhu cầu học để tìm lớp.'); return; }
        if (!useAi && fee && (!/^\d+$/.test(fee) || Number(fee) > 1000000000)) {
            setError('Nhập ngân sách bằng đơn vị đồng, tối đa 1 tỷ đồng.'); return;
        }
        setLoading(true);
        try {
            const response = await findCourseAdvice(useAi ? { query: query.trim() } : {
                criteria: { topic: topic.trim(), days, earliest: earliest || undefined, latest: latest || undefined, maxFee: fee ? Number(fee) : undefined },
            });
            if (response.source === 'manual') {
                setManual(true);
                setHint('AI tạm thời không khả dụng. Bạn có thể chọn điều kiện tìm lớp bên dưới.');
                return;
            }
            const applied = response.criteria;
            setTopic(applied.topic || '');
            setDays(applied.days || []);
            setEarliest(applied.earliest || '');
            setLatest(applied.latest || '');
            setFee(applied.maxFee === undefined ? '' : String(applied.maxFee));
            setCriteria(applied);
            setRows(response.result);
        } catch (err) { setError(workflowError(err, 'Không thể tìm lớp.')); }
        finally { setLoading(false); }
    }

    const navigateToCourse = (row: CourseAdviceRow) => router.push({
        pathname: getPortalRole(role) === 'STUDENT' ? '/(student)/course/[id]' : '/(explore)/course/[id]',
        params: { id: row.course_id, classId: row._id || '' },
    });

    return <RoleScreen eyebrow="Trợ lý AI" title="Tìm lớp phù hợp">
        <FptButton title="Quay lại" variant="ghost" className="mb-3" onPress={() => router.back()} />
        {!canRegisterForCourse(role) ? <FptEmptyState title="Tài khoản chưa có quyền tìm lớp" /> : <>
            <FptCard className="mb-4">
                <FptInput label="Bạn muốn học gì?" multiline maxLength={350} editable={!loading} value={query}
                    onChangeText={setQuery} placeholder="Ví dụ: Học Python, rảnh tối thứ Hai và thứ Tư, dưới 2 triệu" />
                {!query && !loading && !manual ? <PromptExamples examples={[
                    'Mình muốn học Python vào tối thứ Hai và thứ Tư.',
                    'Tìm lớp tiếng Anh cuối tuần dưới 3 triệu đồng.',
                ]} onChoose={setQuery} /> : null}
                <FptButton title="Tìm với AI" loading={loading && !manual} disabled={loading || !query.trim()} onPress={() => { setManual(false); void search(true); }} />
                <FptButton title={manual ? 'Ẩn bộ lọc' : 'Chọn điều kiện lọc'} variant="ghost" className="mt-2"
                    disabled={loading} onPress={() => setManual(!manual)} />
            </FptCard>
            {hint ? <Text accessibilityRole="alert" className="mb-4 rounded-xl bg-amber-50 p-3 text-sm text-amber-800">{hint}</Text> : null}
            {manual ? <FptCard className="mb-4">
                <FptInput label="Môn học hoặc kỹ năng" maxLength={100} value={topic} onChangeText={setTopic} editable={!loading} />
                <FptWeekdayPicker label="Các ngày bạn có thể học" value={days} onChange={setDays} disabled={loading} />
                <FptTimePicker label="Có thể bắt đầu từ" value={earliest} onChange={setEarliest} disabled={loading} />
                <FptTimePicker label="Kết thúc muộn nhất" value={latest} onChange={setLatest} disabled={loading} />
                <FptButton title="Xóa lọc giờ" variant="ghost" size="sm" disabled={loading || (!earliest && !latest)}
                    onPress={() => { setEarliest(''); setLatest(''); }} />
                <FptInput label="Ngân sách tối đa (đồng)" keyboardType="number-pad" value={fee} onChangeText={setFee} editable={!loading} />
                <FptButton title="Áp dụng bộ lọc" disabled={loading} loading={loading} onPress={() => void search(false)} />
            </FptCard> : null}
            {error ? <FptErrorBanner message={error} /> : null}
            {criteria ? <View className="mb-3 rounded-2xl bg-blue-50 p-4">
                <Text className="font-bold text-fpt-blue">{rows.length ? `Tìm thấy ${rows.length} lớp` : 'Điều kiện đã chọn'}</Text>
                <Text className="mt-1 text-sm leading-5 text-slate-700">{criteriaLabel(criteria) || 'Tất cả môn học và khung giờ'}</Text>
            </View> : null}
            {criteria && !rows.length ? <FptEmptyState title="Chưa có lớp khớp điều kiện" description="Thử đổi lịch học, môn học hoặc ngân sách." /> : null}
            {rows.map((row) => <FptCard key={row._id} className="mb-3">
                <Text className="text-base font-bold text-slate-900">{row.course_name}</Text>
                <Text className="mt-1 text-sm text-slate-700">{[row.class_name, row.level].filter(Boolean).join(' · ')}</Text>
                <Text className="mt-2 text-sm text-slate-600">{formatWeekdaysLabel(row.days_of_week)} · {row.start_time}–{row.end_time}</Text>
                <Text className="mb-3 mt-1 text-sm font-semibold text-slate-800">{amount(row.price)} · {
                    row.status === 'FULL' ? 'Có danh sách chờ' : row.available_seats === null ? 'Đang tuyển sinh' : `Còn ${row.available_seats} chỗ`
                }</Text>
                <View className="gap-2">
                    <FptButton title={row.status === 'FULL' ? 'Xem cách giữ chỗ' : 'Xem lớp và ghi danh'} onPress={() => navigateToCourse(row)} />
                    <FptButton title="Gửi yêu cầu tư vấn" variant="outline" onPress={() => router.push({
                        pathname: '/(common)/consultations',
                        params: { course: row.course_name, classId: row._id || '', className: row.class_name || '', context: criteriaLabel(criteria || {}) },
                    })} />
                </View>
            </FptCard>)}
        </>}
    </RoleScreen>;
}
