import { useCallback, useState } from 'react';
import { Text, View } from 'react-native';
import { useFocusEffect, useLocalSearchParams, useRouter, useSegments } from 'expo-router';
import { callCreateMyLead, callFetchMyLeads } from '@/api';
import { workflowError } from '@/api/response';
import { useAppSelector } from '@/redux/hooks';
import { FptBadge, FptButton, FptEmptyState, FptInput, formatDateVi } from '@/components/common';
import FptErrorBanner from '@/components/common/FptErrorBanner';
import { RoleScreen, RoleSection, RoleTile } from '@/components/common/RoleScreen';
import type { ILead } from '@/types/backend';

export default function MyConsultations() {
    const router = useRouter();
    const segments = useSegments();
    const { course: initialCourse, classId, className, context, contextLabel } = useLocalSearchParams<{
        course?: string; classId?: string; className?: string; context?: string; contextLabel?: string;
    }>();
    const user = useAppSelector(state => state.account.user);
    const [phone, setPhone] = useState(user.phone || '');
    const [course, setCourse] = useState(initialCourse || '');
    const [note, setNote] = useState(context ? `${contextLabel || 'Nhu cầu học'}: ${context}` : '');
    const [preferredClass, setPreferredClass] = useState(classId || '');
    const [requests, setRequests] = useState<ILead[]>([]);
    const [busy, setBusy] = useState(false);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [feedback, setFeedback] = useState('');
    const refresh = useCallback(async () => {
        setLoading(true);
        setError('');
        try { setRequests(await callFetchMyLeads()); }
        catch (reason) { setError(workflowError(reason, 'Không tải được yêu cầu tư vấn.')); }
        finally { setLoading(false); }
    }, []);
    useFocusEffect(useCallback(() => { void refresh(); }, [refresh]));

    const submit = async () => {
        if (busy) return;
        setFeedback('');
        setError('');
        if (phone.replace(/\D/g, '').length < 8 || !course.trim()) {
            setError('Nhập số điện thoại hợp lệ và khóa học bạn quan tâm.');
            return;
        }
        setBusy(true);
        try {
            await callCreateMyLead({
                full_name: user.name, email: user.email, phone: phone.trim(), course_name: course.trim(), note: note.trim(),
                preferred_class_id: preferredClass || undefined,
            });
            setCourse('');
            setNote('');
            setPreferredClass('');
            setFeedback('Đã gửi yêu cầu tư vấn.');
            await refresh();
        } catch (reason) { setError(workflowError(reason, 'Chưa gửi được yêu cầu tư vấn.')); }
        finally { setBusy(false); }
    };

    return (
        <RoleScreen eyebrow="Tuyển sinh" title="Tư vấn khóa học" refreshing={loading} onRefresh={() => void refresh()}>
            {segments[0] === '(common)' ? <FptButton title="Quay lại" variant="ghost" onPress={() => router.back()} /> : null}
            {!contextLabel ? <FptButton title="Hỏi đáp quy chế" variant="outline" className="mb-4"
                onPress={() => router.push('/(common)/policy-help')} /> : null}
            {error ? <FptErrorBanner message={error} /> : null}
            <RoleSection title="Yêu cầu của bạn">
                {requests.map(item => <RoleTile key={item._id} title={item.course_name || 'Yêu cầu tư vấn'}
                    subtitle={formatDateVi(item.createdAt)} icon="chatbubble-ellipses-outline"
                    trailing={<FptBadge status={item.status || 'NEW'} size="sm" />} />)}
                {!loading && !requests.length ? <FptEmptyState title="Chưa có yêu cầu tư vấn" icon="chatbubble-ellipses-outline" /> : null}
            </RoleSection>
            <RoleSection title="Gửi yêu cầu mới">
                <View className="rounded-2xl border border-slate-200 bg-white p-4">
                    <Text className="mb-3 text-sm text-slate-600">{user.name} · {user.email}</Text>
                    <FptInput label="Số điện thoại" value={phone} onChangeText={setPhone} keyboardType="phone-pad" editable={!busy} />
                    <FptInput label="Khóa học quan tâm" value={course} onChangeText={(value) => { setCourse(value); setPreferredClass(''); }} editable={!busy} />
                    {preferredClass && className ? <Text className="mb-3 text-sm text-slate-700">Lớp quan tâm · {className}</Text> : null}
                    <FptInput label="Mong muốn của bạn" value={note} onChangeText={setNote} editable={!busy} multiline />
                    {feedback ? <Text accessibilityRole="alert" className="mb-3 text-sm text-green-800">{feedback}</Text> : null}
                    <FptButton title="Gửi yêu cầu tư vấn" variant="secondary" loading={busy} onPress={() => void submit()} />
                </View>
            </RoleSection>
        </RoleScreen>
    );
}
