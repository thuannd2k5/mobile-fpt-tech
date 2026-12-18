import { useEffect, useState } from 'react';
import { ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { callFetchPermissions, callFetchRoles } from '@/api';
import axios from '@/api/axios-customize';
import { responseData, workflowError } from '@/api/response';
import { FptButton, FptEmptyState, FptHeader, FptInput, FptLoading } from '@/components/common';
import FptErrorBanner from '@/components/common/FptErrorBanner';
import { useAppSelector } from '@/redux/hooks';
import { IBackendRes, IPermission, IRole } from '@/types/backend';
import { canUse } from '@/utils/permissions';

export default function CreateAccessScreen() {
    const router = useRouter();
    const { kind } = useLocalSearchParams<{ kind?: string }>();
    const isUser = kind === 'users';
    const title = isUser ? 'Tạo tài khoản' : 'Tạo vai trò';
    const grants = useAppSelector((state) => state.account.user.permissions);
    const allowed = (isUser || kind === 'roles') && canUse(grants, 'POST', '/api/v1/' + kind) &&
        (!isUser || canUse(grants, 'GET', '/api/v1/roles'));
    const listPermissions = canUse(grants, 'GET', '/api/v1/permissions');
    const [roles, setRoles] = useState<IRole[]>([]);
    const [permissions, setPermissions] = useState<IPermission[]>([]);
    const [role, setRole] = useState('');
    const [selected, setSelected] = useState<string[]>([]);
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [description, setDescription] = useState('');
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [loadError, setLoadError] = useState('');
    const [formError, setFormError] = useState('');
    const [attempt, setAttempt] = useState(0);

    useEffect(() => {
        if (!allowed) return;
        let active = true;
        setLoading(true);
        setLoadError('');
        const path = 'current=1&pageSize=1000&sort=name';
        const request = isUser
            ? callFetchRoles(path).then(responseData).then((data) => {
                if (active) setRoles(data.result.filter((item) => item.isActive !== false));
            })
            : listPermissions ? callFetchPermissions(path).then(responseData).then((data) => {
                if (active) setPermissions(data.result);
            }) : Promise.resolve();
        void request.catch((err) => {
            if (active) setLoadError(workflowError(err, 'Không thể tải tùy chọn.'));
        }).finally(() => { if (active) setLoading(false); });
        return () => { active = false; };
    }, [allowed, attempt, isUser, listPermissions]);

    async function save() {
        if (!allowed || saving) return;
        setFormError('');
        if (!name.trim() || (isUser && (!/^\S+@\S+\.\S+$/.test(email.trim()) || password.length < 6 || !role))) {
            setFormError(isUser ? 'Nhập tên, email hợp lệ, mật khẩu ít nhất 6 ký tự và chọn vai trò.' : 'Nhập tên vai trò.');
            return;
        }
        setSaving(true);
        try {
            const payload = isUser
                ? { name: name.trim(), email: email.trim().toLowerCase(), password, role }
                : { name: name.trim(), description: description.trim(), isActive: true, permissions: selected };
            responseData(await axios.post<unknown, IBackendRes<unknown>>('/' + kind, payload));
            router.back();
        } catch (err) { setFormError(workflowError(err, 'Không thể lưu dữ liệu.')); }
        finally { setSaving(false); }
    }

    return <View className="flex-1 bg-fpt-grayBg">
        <FptHeader title={title} showBack onBack={() => { if (!saving) router.back(); }} />
        {!allowed ? <FptEmptyState title="Chưa có quyền thực hiện thao tác" /> : loading ? <FptLoading /> : loadError ?
            <FptErrorBanner message={loadError} onRetry={() => setAttempt((current) => current + 1)} /> :
            <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 16, paddingBottom: 36 }}>
                <FptInput label={isUser ? 'Họ và tên' : 'Tên vai trò'} value={name} onChangeText={setName} editable={!saving} />
                {isUser ? <>
                    <FptInput label="Email" autoCapitalize="none" keyboardType="email-address" value={email} onChangeText={setEmail} editable={!saving} />
                    <FptInput label="Mật khẩu" value={password} onChangeText={setPassword} secureTextEntry editable={!saving} />
                    <Text className="mb-2 text-sm font-semibold text-slate-900">Vai trò</Text>
                    {roles.map(({ _id, name: label }) => _id ? <TouchableOpacity key={_id}
                        accessibilityRole="radio" accessibilityState={{ checked: role === _id }} disabled={saving}
                        onPress={() => setRole(_id)} className={`mb-2 rounded-xl border p-3 ${role === _id ? 'border-fpt-orange bg-orange-50' : 'border-slate-200 bg-white'}`}>
                        <Text className="text-sm text-slate-900">{label}</Text>
                    </TouchableOpacity> : null)}
                    {!roles.length ? <Text className="mb-3 text-sm text-slate-600">Chưa có vai trò đang hoạt động.</Text> : null}
                </> : <>
                    <FptInput label="Mô tả" value={description} onChangeText={setDescription} multiline editable={!saving} />
                    {permissions.length ? <Text className="mb-2 text-sm font-semibold text-slate-900">Quyền được cấp</Text> : null}
                    {permissions.map(({ _id, name: label, method, path }) => _id ? <TouchableOpacity key={_id}
                        accessibilityRole="checkbox" accessibilityState={{ checked: selected.includes(_id) }} disabled={saving}
                        onPress={() => setSelected((current) => current.includes(_id) ? current.filter((id) => id !== _id) : [...current, _id])}
                        className={`mb-2 rounded-xl border p-3 ${selected.includes(_id) ? 'border-fpt-orange bg-orange-50' : 'border-slate-200 bg-white'}`}>
                        <Text className="text-sm font-semibold text-slate-900">{label}</Text>
                        <Text className="mt-1 text-xs text-slate-500">{method} · {path}</Text>
                    </TouchableOpacity> : null)}
                </>}
                {formError ? <FptErrorBanner message={formError} /> : null}
                <FptButton title={title} className="mt-3" loading={saving} disabled={isUser && !roles.length} onPress={() => void save()} />
            </ScrollView>}
    </View>;
}
