import { useState } from 'react';
import { View } from 'react-native';
import { callFetchAccount } from '@/api';
import { responseData, workflowError } from '@/api/response';
import { useAppDispatch, useAppSelector } from '@/redux/hooks';
import { setUserLoginInfo } from '@/redux/slice/accountSlice';
import { FptButton, FptEmptyState, FptHeader } from '@/components/common';
import FptLogoutButton from '@/components/common/FptLogoutButton';
import FptErrorBanner from '@/components/common/FptErrorBanner';

export default function TeacherApplicationScreen() {
    const dispatch = useAppDispatch();
    const status = useAppSelector(state => state.account.user.status);
    const rejected = status?.toUpperCase() === 'REJECTED';
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    async function refresh() {
        if (loading) return;
        setLoading(true);
        setError('');
        try {
            const account = responseData(await callFetchAccount());
            dispatch(setUserLoginInfo(account.user));
        } catch (err) { setError(workflowError(err, 'Không thể cập nhật trạng thái hồ sơ.')); }
        finally { setLoading(false); }
    }

    return (
        <View className="flex-1 bg-fpt-grayBg">
            <FptHeader safeArea title="Hồ sơ giảng viên" rightAction={<FptLogoutButton compact />} />
            {error ? <FptErrorBanner message={error} /> : null}
            <View className="m-4 rounded-3xl border border-slate-200 bg-white p-4">
                <FptEmptyState
                    icon={rejected ? 'close-circle-outline' : 'time-outline'}
                    title={rejected ? 'Hồ sơ chưa được duyệt' : 'Hồ sơ đang chờ duyệt'}
                    description={rejected ? 'Liên hệ phòng đào tạo để được hướng dẫn bổ sung hồ sơ.'
                        : 'Bạn sẽ vào khu vực giảng dạy sau khi quản lý phê duyệt hồ sơ.'}
                />
                <FptButton title="Cập nhật trạng thái" variant="outline" loading={loading} onPress={() => void refresh()} />
            </View>
        </View>
    );
}
