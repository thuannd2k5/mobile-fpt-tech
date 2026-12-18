import { useEffect, useState } from 'react';
import { fetchTeacherAvailability, ManagerPerson, TeacherAvailability } from '@/api/manager';

const time = /^([01]\d|2[0-3]):[0-5]\d$/;
const labels: Record<TeacherAvailability, string> = {
    AVAILABLE: 'Rảnh theo lịch đã khai báo',
    BUSY: 'Đã báo bận',
    BOOKED: 'Đã có lớp trùng lịch',
};

export function useTeacherAvailability(
    teachers: ManagerPerson[], enabled: boolean, days = '', start = '', end = '',
    from = '', to = '', exclude = '',
) {
    start = start.trim();
    end = end.trim();
    from = from.slice(0, 10);
    to = to.slice(0, 10);
    const query = enabled && days && time.test(start) && time.test(end) && start < end && from && to && from <= to
        ? new URLSearchParams({ days, start, end, from, to, exclude }).toString()
        : '';
    const [result, setResult] = useState<{ query: string; statuses?: Record<string, TeacherAvailability> }>();
    const [attempt, setAttempt] = useState(0);
    useEffect(() => {
        if (!query) return;
        let active = true;
        void fetchTeacherAvailability(query)
            .then((items) => {
                if (active) setResult({ query, statuses: Object.fromEntries(items.map((item) => [item.teacher_id, item.availability])) });
            })
            .catch(() => { if (active) setResult({ query }); });
        return () => { active = false; };
    }, [query, attempt]);
    const checked = !!query && result?.query === query;
    const statuses = checked ? result.statuses : undefined;
    const blocked = (id: string) => statuses?.[id] === 'BUSY' || statuses?.[id] === 'BOOKED';
    const options = teachers.filter((teacher) => !blocked(teacher._id))
        .sort((a, b) => Number(statuses?.[b._id] === 'AVAILABLE') - Number(statuses?.[a._id] === 'AVAILABLE'))
        .map((teacher) => ({
            id: teacher._id, title: teacher.full_name || teacher.name,
            subtitle: [statuses ? (labels[statuses[teacher._id]] || 'Chưa xác nhận rảnh khung giờ này') : '', teacher.subject, teacher.email]
                .filter(Boolean).join(' · '),
        }));
    return {
        options, blocked,
        loading: !!query && !checked,
        error: checked && !statuses ? 'Không thể kiểm tra lịch giảng viên.' : '',
        retry: () => { setResult(undefined); setAttempt((value) => value + 1); },
    };
}
