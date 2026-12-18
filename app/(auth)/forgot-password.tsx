import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { requestPasswordReset, resetPassword } from '@/api';
import { workflowError } from '@/api/response';
import { FptButton, FptCard, FptHeader, FptInput } from '@/components/common';
import FptErrorBanner from '@/components/common/FptErrorBanner';

export default function ForgotPasswordScreen() {
    const router = useRouter();
    const [email, setEmail] = useState('');
    const [requested, setRequested] = useState(false);
    const [done, setDone] = useState(false);
    const [code, setCode] = useState('');
    const [password, setPassword] = useState('');
    const [confirmation, setConfirmation] = useState('');
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(false);

    const request = async () => {
        if (busy) return;
        if (!email.trim()) {
            setError('Vui lòng nhập email đăng nhập.');
            return;
        }
        setBusy(true);
        setError('');
        try {
            await requestPasswordReset(email.trim());
            setRequested(true);
        } catch (reason) {
            setError(workflowError(reason, 'Chưa thể gửi mã. Vui lòng thử lại.'));
        } finally {
            setBusy(false);
        }
    };

    const reset = async () => {
        if (busy) return;
        if (!/^[0-9a-f]{24}$/i.test(code.trim()) || password.length < 8 || password !== confirmation) {
            setError('Kiểm tra mã trong email và nhập hai mật khẩu giống nhau, ít nhất 8 ký tự.');
            return;
        }
        setBusy(true);
        setError('');
        try {
            await resetPassword(email.trim(), code.trim(), password);
            setCode('');
            setPassword('');
            setConfirmation('');
            setDone(true);
        } catch (reason) {
            setError(workflowError(reason, 'Không thể đổi mật khẩu. Vui lòng thử lại.'));
        } finally {
            setBusy(false);
        }
    };

    return (
        <View className="flex-1 bg-fpt-grayBg">
            <FptHeader safeArea showBack title="Đặt lại mật khẩu" />
            <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} className="flex-1">
                <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 20 }}>
                    <FptCard className="w-full max-w-[460px] self-center">
                        {error ? <FptErrorBanner message={error} /> : null}
                        {done ? <>
                            <Text className="mb-4 text-sm leading-6 text-slate-700">Mật khẩu đã được đặt lại. Hãy đăng nhập bằng mật khẩu mới.</Text>
                            <FptButton title="Về đăng nhập" onPress={() => router.replace('/(auth)/login')} />
                        </> : <>
                            <FptInput label="Email đăng nhập" value={email} onChangeText={setEmail} keyboardType="email-address"
                                autoComplete="email" autoCapitalize="none" autoCorrect={false} editable={!busy && !requested} />
                            {requested ? <>
                                <Text className="mb-4 text-sm leading-6 text-slate-700">
                                    Nếu email đã đăng ký, mã có hiệu lực trong 15 phút sẽ được gửi đến hộp thư của bạn.
                                </Text>
                                <FptInput label="Mã trong email" value={code} onChangeText={setCode} maxLength={24}
                                    autoCapitalize="none" autoCorrect={false} editable={!busy} />
                                <FptInput label="Mật khẩu mới" value={password} onChangeText={setPassword}
                                    isPassword autoComplete="new-password" editable={!busy} />
                                <FptInput label="Nhập lại mật khẩu mới" value={confirmation} onChangeText={setConfirmation}
                                    isPassword autoComplete="new-password" editable={!busy} />
                                <FptButton title="Đặt lại mật khẩu" loading={busy} onPress={() => void reset()} />
                                <FptButton title="Gửi lại mã" variant="ghost" disabled={busy} onPress={() => void request()} />
                                <FptButton title="Dùng email khác" variant="ghost" disabled={busy}
                                    onPress={() => { setRequested(false); setError(''); setCode(''); setPassword(''); setConfirmation(''); }} />
                            </> : <FptButton title="Gửi mã qua email" loading={busy} onPress={() => void request()} />}
                        </>}
                    </FptCard>
                </ScrollView>
            </KeyboardAvoidingView>
        </View>
    );
}
