import { useCallback, useState } from 'react';
import { Text } from 'react-native';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import axios, { aiRequestConfig } from '@/api/axios-customize';
import { responseData, workflowError } from '@/api/response';
import { FptButton, FptCard, FptEmptyState, FptInput, FptLoading } from '@/components/common';
import FptErrorBanner from '@/components/common/FptErrorBanner';
import { RoleScreen } from '@/components/common/RoleScreen';
import type { IBackendRes } from '@/types/backend';
import { confirmAction } from '@/utils/confirmAction';

type SupportAlert = { enrollment_id: string; student_name: string; reasons: string[] };

export default function LearnerSupportScreen() {
    const router = useRouter();
    const { id } = useLocalSearchParams<{ id: string }>();
    const path = `/learner-support/classes/${id}`;
    const [alerts, setAlerts] = useState<SupportAlert[]>([]);
    const [active, setActive] = useState('');
    const [message, setMessage] = useState('');
    const [loading, setLoading] = useState(true);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const [notice, setNotice] = useState('');

    const load = useCallback(async () => {
        setLoading(true); setError('');
        try { setAlerts(responseData(await axios.get<unknown, IBackendRes<SupportAlert[]>>(path))); }
        catch (err) { setError(workflowError(err, 'Không tải được cảnh báo.')); }
        finally { setLoading(false); }
    }, [path]);
    useFocusEffect(useCallback(() => { void load(); }, [load]));

    async function draft() {
        if (!active || busy) return;
        setBusy(true); setError(''); setNotice('');
        try {
            const result = responseData(await axios.post<unknown, IBackendRes<{ source: string; message: string }>>(`${path}/${active}/draft`, undefined, aiRequestConfig));
            setMessage(result.message);
            if (result.source === 'template') setNotice('Đã dùng lời nhắc mẫu. Bạn có thể sửa nội dung trước khi gửi.');
        } catch (err) { setError(workflowError(err, 'Không tạo được bản nháp.')); }
        finally { setBusy(false); }
    }

    async function send() {
        if (!active || busy || !message.trim()) return;
        setBusy(true); setError(''); setNotice('');
        try {
            responseData(await axios.post<unknown, IBackendRes<{ _id: string }>>(`${path}/${active}/remind`, { message: message.trim() }));
            setNotice('Đã gửi thông báo cho học viên.');
            setActive(''); setMessage('');
        } catch (err) { setError(workflowError(err, 'Không gửi được lời nhắc.')); }
        finally { setBusy(false); }
    }

    return <RoleScreen eyebrow="Giảng viên" title="Học viên cần hỗ trợ" refreshing={loading} onRefresh={() => { if (!busy) void load(); }}>
        <FptButton title="Quay lại" variant="ghost" className="mb-3" onPress={() => router.back()} disabled={busy} />
        {error ? <FptErrorBanner message={error} /> : null}
        {notice ? <Text accessibilityRole="alert" className="mb-3 rounded-xl bg-blue-50 p-3 text-sm text-slate-700">{notice}</Text> : null}
        {loading ? <FptLoading fullScreen={false} /> : alerts.length ? alerts.map(item => <FptCard className="mb-3" key={item.enrollment_id}>
            <Text className="font-bold text-slate-900">{item.student_name}</Text>
            {item.reasons.map(reason => <Text key={reason} className="mt-1 text-sm text-slate-700">{reason}</Text>)}
            {active === item.enrollment_id ? <>
                <FptButton title="Tạo bản nháp bằng AI" variant="outline" className="my-3" disabled={busy || !!message.trim()}
                    onPress={() => void draft()} />
                <FptInput label="Lời nhắc gửi học viên" value={message} onChangeText={setMessage} maxLength={500} multiline editable={!busy} />
                <FptButton title="Gửi thông báo" disabled={busy || !message.trim()}
                    onPress={() => confirmAction('Gửi lời nhắc', `Gửi thông báo cho ${item.student_name}?`, 'Gửi', () => void send(), false)} />
                <FptButton title="Đóng" variant="ghost" disabled={busy} onPress={() => { setActive(''); setMessage(''); }} />
            </> : <FptButton title="Soạn lời nhắc" variant="outline" className="mt-3" disabled={busy}
                onPress={() => { setActive(item.enrollment_id); setMessage(''); setNotice(''); }} />}
        </FptCard>) : !error ? <FptEmptyState title="Chưa có cảnh báo" description="Cảnh báo dựa trên điểm danh và điểm đã công bố." /> : null}
    </RoleScreen>;
}
