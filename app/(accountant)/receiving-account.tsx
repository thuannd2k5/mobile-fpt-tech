import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Text, TouchableOpacity, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { fetchReceivingAccount, ReceivingSettings, saveReceivingAccount } from '@/api/receivingAccount';
import { workflowError } from '@/api/response';
import { RoleScreen } from '@/components/common/RoleScreen';
import { FptButton, FptCard, FptInput } from '@/components/common';
import FptErrorBanner from '@/components/common/FptErrorBanner';
import { pickVietQR } from '@/features/finance/pickVietQR';
import { VietQRCode } from '@/features/finance/VietQRCode';
import { useAppSelector } from '@/redux/hooks';
import { canUse } from '@/utils/permissions';
import { confirmAction } from '@/utils/confirmAction';
import { isDestination, vietQR } from '@/utils/vietqr';

export default function ReceivingAccountScreen() {
    const router = useRouter();
    const permissions = useAppSelector(state => state.account.user.permissions);
    const allowed = canUse(permissions, 'PATCH', '/api/v1/payments/:id');
    const [settings, setSettings] = useState<ReceivingSettings>();
    const [bankId, setBankId] = useState('');
    const [search, setSearch] = useState('');
    const [accountNumber, setAccountNumber] = useState('');
    const [accountName, setAccountName] = useState('');
    const [busy, setBusy] = useState<'load' | 'pick' | 'save' | ''>('load');
    const [retry, setRetry] = useState(0);
    const [imageError, setImageError] = useState('');
    const [error, setError] = useState('');
    const [saved, setSaved] = useState(false);
    const current = settings?.account;
    const banks = settings?.banks ?? {};
    const choices = Object.entries(banks).filter(([id, name]) =>
        (name + ' ' + id).toLowerCase().includes(search.trim().toLowerCase())
    ).sort((a, b) => a[1].localeCompare(b[1]));
    const destination = { bankId, accountNumber };
    const valid = !!banks[bankId] && isDestination(destination);
    const holder = accountName.trim().replace(/\s+/g, ' ');
    const unchanged = current && current.bankId === bankId &&
        current.accountNumber === accountNumber && current.accountName === holder;

    function reset(data: ReceivingSettings) {
        setSettings(data);
        setSearch('');
        setBankId(data.account?.bankId ?? '');
        setAccountNumber(data.account?.accountNumber ?? '');
        setAccountName(data.account?.accountName ?? '');
    }

    useEffect(() => {
        if (!allowed) return;
        let active = true;
        fetchReceivingAccount()
            .then(data => { if (active) reset(data); })
            .catch(reason => { if (active) setError(workflowError(reason, 'Không tải được tài khoản nhận.')); })
            .finally(() => { if (active) setBusy(''); });
        return () => { active = false; };
    }, [allowed, retry]);

    function reload() {
        setBusy('load');
        setError('');
        setImageError('');
        setSaved(false);
        setRetry(value => value + 1);
    }

    async function chooseImage() {
        setBusy('pick');
        setImageError('');
        setError('');
        setSaved(false);
        try {
            const result = await pickVietQR();
            if (!result) return;
            if (!banks[result.bankId]) throw new Error('Ngân hàng trên mã QR chưa được hỗ trợ.');
            setSearch('');
            setBankId(result.bankId);
            setAccountNumber(result.accountNumber);
            setAccountName('');
        } catch (reason) { setImageError(workflowError(reason, 'Không đọc được ảnh VietQR.')); }
        finally { setBusy(''); }
    }

    async function save(revision: number) {
        setBusy('save');
        setImageError('');
        setError('');
        try {
            reset(await saveReceivingAccount({ ...destination, accountName: holder, revision }));
            setSaved(true);
        } catch (reason) { setError(workflowError(reason, 'Không lưu được tài khoản.')); }
        finally { setBusy(''); }
    }

    return <RoleScreen title="QR nhận học phí" eyebrow="Kế toán">
        <FptButton title="Quay lại" variant="ghost" size="sm" className="mb-3 self-start"
            onPress={() => router.canGoBack() ? router.back() : router.replace('/(accountant)')} />
        {!allowed ? <FptErrorBanner message="Bạn cần quyền cập nhật thanh toán." /> :
            busy === 'load' ? <ActivityIndicator color="#F26522" /> : <>
                {settings ? <>
                    <FptCard className="mb-4">
                        <Text className="text-xs font-semibold uppercase text-fpt-blue">Tài khoản đang nhận</Text>
                        <Text className="mt-2 text-base font-bold text-slate-900">
                            {current ? current.bankName + ' · ' + current.accountNumber : 'Chưa thiết lập'}
                        </Text>
                        {current && <Text className="mt-1 text-sm text-slate-700">{current.accountName}</Text>}
                    </FptCard>
                    <FptCard>
                        <FptButton title="Chọn ảnh VietQR" variant="outline" loading={busy === 'pick'} disabled={!!busy}
                            iconLeft={<Ionicons name="image-outline" size={20} color="#F26522" />}
                            onPress={() => void chooseImage()} />
                        {imageError ? <FptErrorBanner message={imageError} /> : null}
                        <Text className="my-3 text-sm leading-5 text-slate-600">
                            Ảnh chỉ dùng để đọc ngân hàng và số tài khoản. Bạn cũng có thể nhập thủ công.
                        </Text>
                        {bankId ? <TouchableOpacity accessibilityRole="button" disabled={!!busy}
                            className="mb-4 flex-row items-center justify-between rounded-xl bg-blue-50 p-3"
                            onPress={() => { setBankId(''); setAccountName(''); setSaved(false); }}>
                            <Text className="font-semibold text-fpt-blue">{banks[bankId]} · {bankId}</Text>
                            <Text className="font-bold text-fpt-blue">Đổi</Text>
                        </TouchableOpacity> : <>
                            <FptInput label="Ngân hàng" placeholder="Tìm theo tên hoặc mã BIN" editable={!busy}
                                value={search} onChangeText={setSearch} />
                            <View className="mb-4 flex-row flex-wrap gap-2">
                                {choices.length === 0 && <Text className="text-sm text-slate-600">Không tìm thấy ngân hàng.</Text>}
                                {choices.slice(0, 8).map(([id, name]) =>
                                    <TouchableOpacity key={id} accessibilityRole="button" disabled={!!busy}
                                        className="rounded-xl bg-blue-50 px-3 py-3" onPress={() => { setBankId(id); setSearch(''); }}>
                                        <Text className="font-semibold text-fpt-blue">{name}</Text>
                                    </TouchableOpacity>)}
                            </View>
                        </>}
                        <FptInput label="Số tài khoản" value={accountNumber} editable={!busy} keyboardType="number-pad"
                            placeholder="Nhập 4 đến 19 chữ số"
                            error={accountNumber && !/^\d{4,19}$/.test(accountNumber) ? 'Số tài khoản cần có từ 4 đến 19 chữ số.' : undefined}
                            onChangeText={value => { setAccountNumber(value); setAccountName(''); setSaved(false); }} />
                        <FptInput label="Tên chủ tài khoản" placeholder="Nhập đúng tên hiển thị tại ngân hàng"
                            autoCapitalize="characters" editable={!busy} value={accountName} maxLength={100}
                            onChangeText={value => { setAccountName(value); setSaved(false); }} />
                        {valid && <>
                            <VietQRCode value={vietQR(destination)} />
                            <Text className="mb-4 text-center text-sm leading-5 text-slate-600">
                                Quét thử để kiểm tra người nhận. Mã của học viên sẽ có thêm số tiền và nội dung theo hóa đơn.
                            </Text>
                        </>}
                        <FptButton title="Lưu mã QR nhận học phí" loading={busy === 'save'}
                            disabled={!!busy || !valid || holder.length < 3 || !!unchanged}
                            onPress={() => confirmAction('Xác nhận tài khoản nhận học phí',
                                banks[bankId] + ' · ' + accountNumber + '\n' + holder +
                                '\n\nHọc viên sẽ thấy tài khoản này khi mở thanh toán. Bạn đã kiểm tra người nhận?',
                                'Xác nhận lưu', () => void save(settings.revision), false)} />
                        {saved && <Text accessibilityRole="alert" className="mt-3 text-center font-bold text-green-700">
                            Đã cập nhật mã QR nhận học phí.
                        </Text>}
                    </FptCard>
                </> : null}
                {error ? <FptErrorBanner message={error} /> : null}
                {error ? <FptButton title="Tải lại tài khoản đang nhận" variant="ghost" onPress={reload} /> : null}
            </>}
    </RoleScreen>;
}
