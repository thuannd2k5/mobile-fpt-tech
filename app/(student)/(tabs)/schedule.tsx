import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Text, TouchableOpacity, View, Modal } from 'react-native';
import { useRouter } from 'expo-router';
import { callFetchMyEnrollments, callCancelMyEnrollment } from '@/api';
import { IPortalEnrollment } from '@/types/backend';
import {
    RoleScreen,
    RoleSection,
    RoleTile,
} from '@/components/common/RoleScreen';
import {
    FptButton,
    FptBadge,
    FptEmptyState,
    FptLoading,
    WEEKDAY_OPTIONS,
    formatDateVi,
    formatWeekdaysLabel,
} from '@/components/common';
import FptErrorBanner from '@/components/common/FptErrorBanner';
export default function MyClasses() {
    const router = useRouter();
    const [items, setItems] = useState<IPortalEnrollment[]>([]),
        [busy, setBusy] = useState(true),
        [error, setError] = useState(''),
        [selected, setSelected] = useState<IPortalEnrollment | null>(null),
        [saving, setSaving] = useState(false),
        [selectedDay, setSelectedDay] = useState<string>(() => {
            const idx = (new Date().getDay() + 6) % 7;
            return WEEKDAY_OPTIONS[idx]?.value || 'Monday';
        });
    const load = useCallback(async () => {
        setBusy(true);
        setError('');
        try {
            const r = await callFetchMyEnrollments();
            setItems(r.data || []);
        } catch {
            setError('Không tải được danh sách lớp.');
        } finally {
            setBusy(false);
        }
    }, []);
    useEffect(() => {
        void load();
    }, [load]);
    const cancel = async () => {
        if (!selected?._id) return;
        setSaving(true);
        try {
            await callCancelMyEnrollment(selected._id);
            setSelected(null);
            await load();
        } catch (e: any) {
            setError(
                e?.message ||
                    'Không thể hủy ghi danh này. Vui lòng kiểm tra học phí.',
            );
            setSelected(null);
        } finally {
            setSaving(false);
        }
    };
    const activeItems = useMemo(
        () => items.filter((e) => e.status !== 'CANCELLED'),
        [items],
    );
    const daySchedule = useMemo(
        () =>
            activeItems.filter((e) =>
                e.class_id?.days_of_week?.includes(selectedDay),
            ),
        [activeItems, selectedDay],
    );

    return (
        <RoleScreen
            eyebrow="Học viên · Lớp học"
            title="Lịch học & Lớp học"
            subtitle="Thời khóa biểu theo tuần và danh sách lớp đã ghi danh."
            refreshing={busy}
            onRefresh={() => void load()}
        >
            {error ? (
                <FptErrorBanner message={error} onRetry={() => void load()} />
            ) : null}
            {busy ? (
                <FptLoading fullScreen={false} />
            ) : (
                <>
                    <RoleSection title="Thời khóa biểu trong tuần">
                        <View className="mb-3 flex-row flex-wrap gap-2">
                            {WEEKDAY_OPTIONS.map((day) => {
                                const active = selectedDay === day.value;
                                return (
                                    <TouchableOpacity
                                        key={day.value}
                                        onPress={() => setSelectedDay(day.value)}
                                        className={`min-w-[42px] items-center rounded-xl border px-3 py-2 ${
                                            active
                                                ? 'border-fpt-orange bg-fpt-orange'
                                                : 'border-slate-200 bg-white'
                                        }`}
                                    >
                                        <Text
                                            className={`text-xs font-bold ${
                                                active ? 'text-white' : 'text-slate-700'
                                            }`}
                                        >
                                            {day.short}
                                        </Text>
                                    </TouchableOpacity>
                                );
                            })}
                        </View>
                        {daySchedule.length ? (
                            daySchedule.map((e) => (
                                <View key={`day-${e._id}`} className="mb-3">
                                    <RoleTile
                                        icon="time-outline"
                                        title={
                                            e.class_id?.course_id?.name ||
                                            e.class_id?.class_name ||
                                            'Lớp học'
                                        }
                                        subtitle={`${e.class_id?.start_time || '—'} – ${e.class_id?.end_time || '—'} · Phòng ${e.class_id?.room || 'Chưa xếp'}`}
                                        trailing={<FptBadge status={e.status} size="sm" />}
                                        onPress={() =>
                                            e.class_id?._id &&
                                            router.push(
                                                ('/(student)/class/' + e.class_id._id) as never,
                                            )
                                        }
                                    />
                                </View>
                            ))
                        ) : (
                            <View className="mb-4 rounded-2xl border border-slate-100 bg-white p-4">
                                <Text className="text-xs text-slate-500">
                                    Không có lịch học vào {WEEKDAY_OPTIONS.find((d) => d.value === selectedDay)?.label || selectedDay}.
                                </Text>
                            </View>
                        )}
                    </RoleSection>

                    <RoleSection title="Các lớp đã ghi danh">
                        {items.map((e) => (
                            <View key={e._id} className="mb-4">
                                <RoleTile
                                    icon="school-outline"
                                    title={
                                        e.class_id?.course_id?.name ||
                                        e.class_id?.class_name ||
                                        'Lớp học'
                                    }
                                    subtitle={[
                                        `${e.class_id?.room ? `Phòng ${e.class_id.room}` : 'Chưa xếp phòng'} · ${e.class_id?.start_time || 'Chưa xếp giờ'} – ${e.class_id?.end_time || ''}`,
                                        e.class_id?.days_of_week?.length
                                            ? `Lịch: ${formatWeekdaysLabel(e.class_id.days_of_week)}`
                                            : '',
                                        e.class_id?.start_date || e.class_id?.end_date
                                            ? `${formatDateVi(e.class_id.start_date) || '—'} → ${formatDateVi(e.class_id.end_date) || '—'}`
                                            : '',
                                    ]
                                        .filter(Boolean)
                                        .join('\n')}
                                    trailing={
                                        <FptBadge status={e.status} size="sm" />
                                    }
                                onPress={() =>
                                    e.class_id?._id &&
                                    router.push(
                                        ('/(student)/class/' +
                                            e.class_id._id) as never,
                                    )
                                }
                            />
                            {e.status === 'WAITING_PAYMENT' ? (
                                <FptButton
                                    title="Hủy ghi danh"
                                    variant="ghost"
                                    size="sm"
                                    onPress={() => setSelected(e)}
                                />
                            ) : null}
                        </View>
                    ))}
                    {!items.length && !error ? (
                        <FptEmptyState title="Chưa có lớp học" />
                    ) : null}
                </RoleSection>
                </>
            )}
            <Modal
                visible={!!selected}
                transparent
                animationType="fade"
                onRequestClose={() => {
                    if (!saving) setSelected(null);
                }}
            >
                <View className="flex-1 items-center justify-center bg-black/50 px-6">
                    <View className="w-full max-w-[400px] rounded-3xl bg-white p-6">
                        <Text className="mb-3 text-xl font-bold text-slate-900">
                            Hủy ghi danh?
                        </Text>
                        <Text className="mb-5 text-sm leading-6 text-slate-500">
                            Hệ thống chỉ cho phép hủy khi trạng thái ghi danh và
                            hóa đơn đáp ứng điều kiện.
                        </Text>
                        <FptButton
                            title="Xác nhận hủy ghi danh"
                            variant="danger"
                            loading={saving}
                            onPress={cancel}
                        />
                        <View className="mt-3">
                            <FptButton
                                title="Giữ lại"
                                variant="ghost"
                                disabled={saving}
                                onPress={() => setSelected(null)}
                            />
                        </View>
                    </View>
                </View>
            </Modal>
        </RoleScreen>
    );
}
