import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { requestPasswordReset, resetPassword } from '@/api';
import { workflowError } from '@/api/response';
import { FptButton, FptHeader, FptInput } from '@/components/common';
import FptErrorBanner from '@/components/common/FptErrorBanner';

export default function ForgotPasswordScreen() {
    const router = useRouter();
    const [email, setEmail] = useState('');
    const [step, setStep] = useState<'email' | 'code' | 'done'>('email');
    const [code, setCode] = useState('');
    const [password, setPassword] = useState('');
    const [confirmation, setConfirmation] = useState('');
    const [fields, setFields] = useState<{ email?: string; code?: string; password?: string; confirmation?: string }>({});
    const [error, setError] = useState('');
    const [resendMessage, setResendMessage] = useState('');
    const [busy, setBusy] = useState<'email' | 'code'>();
    const clearPasswords = () => { setCode(''); setPassword(''); setConfirmation(''); };

    const request = async () => {
        if (busy) return;
        setError('');
        setResendMessage('');
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
            setFields({ email: 'Nhập địa chỉ email hợp lệ.' });
            return;
        }
        setFields({});
        setBusy('email');
        try {
            await requestPasswordReset(email.trim());
            if (step === 'code') setResendMessage('Đã gửi lại yêu cầu. Vui lòng kiểm tra email.');
            setStep('code');
        } catch (reason) {
            setError(workflowError(reason, 'Chưa thể gửi mã. Vui lòng thử lại.'));
        } finally {
            setBusy(undefined);
        }
    };

    const reset = async () => {
        if (busy) return;
        setError('');
        const invalid = {
            code: /^[0-9a-f]{24}$/i.test(code.trim()) ? undefined : 'Nhập đủ mã gồm 24 ký tự trong email.',
            password: password.length >= 8 ? undefined : 'Mật khẩu cần ít nhất 8 ký tự.',
            confirmation: password === confirmation ? undefined : 'Mật khẩu nhập lại chưa khớp.',
        };
        setFields(invalid);
        if (Object.values(invalid).some(Boolean)) return;
        setBusy('code');
        try {
            await resetPassword(email.trim(), code.trim(), password);
            clearPasswords();
            setStep('done');
        } catch (reason) {
            setError(workflowError(reason, 'Không thể đổi mật khẩu. Vui lòng thử lại.'));
        } finally {
            setBusy(undefined);
        }
    };

    const editEmail = () => {
        setStep('email');
        setError('');
        setFields({});
        setResendMessage('');
        clearPasswords();
    };

    return (
        <View className="flex-1 bg-fpt-grayBg">
            <FptHeader safeArea showBack title="Khôi phục tài khoản" />
            <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} className="flex-1">
                <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 16, paddingBottom: 32 }}>
                    <View className="w-full max-w-[460px] self-center">
                        {step !== 'done' ? <View className="mb-4 flex-row gap-2">
                            <Step label="1. Email" active={step === 'email'} />
                            <Step label="2. Mật khẩu mới" active={step === 'code'} />
                        </View> : null}
                        <View className="rounded-3xl border border-slate-200 bg-white p-4">
                            <View className={`mb-3 h-12 w-12 items-center justify-center rounded-2xl ${step === 'done' ? 'bg-green-50' : 'bg-blue-50'}`}>
                                <Ionicons name={step === 'done' ? 'checkmark-circle-outline' : step === 'email' ? 'key-outline' : 'lock-closed-outline'}
                                    size={25} color={step === 'done' ? '#166534' : '#0050B3'} />
                            </View>
                            <Text accessibilityRole="header" className="text-2xl font-bold leading-8 text-slate-900">
                                {step === 'done' ? 'Đã đổi mật khẩu' : step === 'email' ? 'Quên mật khẩu?' : 'Tạo mật khẩu mới'}
                            </Text>
                            <Text className="mb-4 mt-1.5 text-sm leading-6 text-slate-600">
                                {step === 'done' ? 'Bạn có thể đăng nhập bằng mật khẩu mới.'
                                    : step === 'email' ? 'Nhập email bạn dùng để đăng nhập FPT Education.'
                                    : 'Mã gửi đến email đã đăng ký có hiệu lực trong 15 phút.'}
                            </Text>
                            {error ? <FptErrorBanner message={error} /> : null}
                            {step === 'done' ? (
                                <FptButton title="Về đăng nhập" variant="secondary" onPress={() => router.replace('/(auth)/login')} />
                            ) : step === 'email' ? (
                                <>
                                    <FptInput label="Email đăng nhập" placeholder="ten@example.com" value={email} error={fields.email}
                                        onChangeText={value => { setEmail(value); setFields({}); }} keyboardType="email-address"
                                        autoComplete="email" autoCapitalize="none" autoCorrect={false} editable={!busy}
                                        returnKeyType="go" onSubmitEditing={() => void request()} />
                                    <FptButton title="Gửi mã xác nhận" variant="secondary" loading={busy === 'email'} onPress={() => void request()} />
                                </>
                            ) : (
                                <>
                                    <View className="mb-4 flex-row flex-wrap items-center justify-between gap-x-2 rounded-xl bg-blue-50 px-3 py-1.5">
                                        <Text className="min-w-0 flex-1 text-sm font-semibold text-slate-800">{email.trim()}</Text>
                                        <Pressable accessibilityRole="button" onPress={editEmail} disabled={!!busy}
                                            className="min-h-[44px] justify-center px-1">
                                            <Text className="text-sm font-semibold text-fpt-blue">Đổi email</Text>
                                        </Pressable>
                                    </View>
                                    <FptInput label="Mã trong email" value={code} error={fields.code} placeholder="Dán mã gồm 24 ký tự"
                                        onChangeText={value => { setCode(value.replace(/\s/g, '')); setFields(previous => ({ ...previous, code: undefined })); }}
                                        autoCapitalize="none" autoCorrect={false} autoComplete="one-time-code" editable={!busy} />
                                    <FptInput label="Mật khẩu mới" value={password} error={fields.password} placeholder="Ít nhất 8 ký tự"
                                        onChangeText={value => { setPassword(value); setFields(previous => ({ ...previous, password: undefined })); }}
                                        isPassword autoComplete="new-password" editable={!busy} />
                                    <FptInput label="Xác nhận mật khẩu" value={confirmation} error={fields.confirmation}
                                        onChangeText={value => { setConfirmation(value); setFields(previous => ({ ...previous, confirmation: undefined })); }}
                                        isPassword autoComplete="new-password" editable={!busy} returnKeyType="go" onSubmitEditing={() => void reset()} />
                                    <FptButton title="Đặt lại mật khẩu" variant="secondary" loading={busy === 'code'} disabled={busy === 'email'} onPress={() => void reset()} />
                                    <FptButton title="Gửi lại mã" variant="ghost" loading={busy === 'email'} disabled={busy === 'code'} onPress={() => void request()} />
                                    {resendMessage ? <Text accessibilityRole="alert" className="text-center text-xs leading-5 text-green-800">{resendMessage}</Text> : null}
                                </>
                            )}
                        </View>
                    </View>
                </ScrollView>
            </KeyboardAvoidingView>
        </View>
    );
}

function Step({ label, active }: { label: string; active: boolean }) {
    return (
        <View className={`flex-1 rounded-xl border px-2 py-2.5 ${active ? 'border-blue-100 bg-blue-50' : 'border-slate-200 bg-white'}`}>
            <Text accessibilityState={{ selected: active }}
                className={`text-center text-xs font-semibold ${active ? 'text-fpt-blue' : 'text-slate-500'}`}>{label}</Text>
        </View>
    );
}
