import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Text, TouchableOpacity, View } from "react-native";
import { useRouter } from "expo-router";
import { callFetchMyEnrollments, callFetchMyInvoices } from "@/api";
import { IPortalEnrollment, IPortalInvoice } from "@/types/backend";
import {
  RoleScreen,
  RoleSection,
  RoleTile,
} from "@/components/common/RoleScreen";
import {
  FptBadge,
  FptEmptyState,
  FptLoading,
  WEEKDAY_OPTIONS,
  formatWeekdaysLabel,
} from "@/components/common";
import FptErrorBanner from "@/components/common/FptErrorBanner";
import {
  getEnrollmentIdFromInvoice,
  isEnrollmentScheduleVisible,
} from "@/utils/enrollments";

export default function StudentSchedule() {
  const router = useRouter();
  const [items, setItems] = useState<IPortalEnrollment[]>([]);
  const [invoices, setInvoices] = useState<IPortalInvoice[]>([]);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState("");
  const [selectedDay, setSelectedDay] = useState<string>(() => {
    const index = (new Date().getDay() + 6) % 7;
    return WEEKDAY_OPTIONS[index]?.value || "Monday";
  });

  const load = useCallback(async () => {
    setBusy(true);
    setError("");
    try {
      const [enrollmentsResponse, invoicesResponse] = await Promise.all([
        callFetchMyEnrollments(),
        callFetchMyInvoices(),
      ]);
      setItems(enrollmentsResponse.data || []);
      setInvoices(invoicesResponse.data || []);
    } catch {
      setItems([]);
      setInvoices([]);
      setError("Không tải được lịch học. Vui lòng thử lại.");
    } finally {
      setBusy(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const paidEnrollmentIds = useMemo(
    () =>
      new Set(
        invoices
          .filter((invoice) => invoice.status?.toUpperCase() === "PAID")
          .map((invoice) => getEnrollmentIdFromInvoice(invoice.enrollment_id))
          .filter((id): id is string => !!id),
      ),
    [invoices],
  );
  const paidEnrollments = useMemo(
    () =>
      items.filter((enrollment) =>
        isEnrollmentScheduleVisible(
          enrollment.status,
          enrollment._id,
          paidEnrollmentIds,
        ),
      ),
    [items, paidEnrollmentIds],
  );
  const daySchedule = useMemo(
    () =>
      paidEnrollments.filter((enrollment) =>
        enrollment.class_id?.days_of_week?.includes(selectedDay),
      ),
    [paidEnrollments, selectedDay],
  );

  return (
    <RoleScreen
      eyebrow="Học viên · Thời khóa biểu"
      title="Lịch học"
      subtitle="Lịch chỉ hiển thị những lớp đã thanh toán đầy đủ học phí."
      refreshing={busy}
      onRefresh={() => void load()}
    >
      {error ? (
        <FptErrorBanner message={error} onRetry={() => void load()} />
      ) : null}
      {busy && !items.length ? (
        <FptLoading fullScreen={false} />
      ) : paidEnrollments.length ? (
        <RoleSection title="Thời khóa biểu trong tuần">
          <View className="mb-3 flex-row flex-wrap gap-2">
            {WEEKDAY_OPTIONS.map((day) => {
              const active = selectedDay === day.value;
              return (
                <TouchableOpacity
                  key={day.value}
                  onPress={() => setSelectedDay(day.value)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  className={`min-w-[42px] items-center rounded-xl border px-3 py-2 ${
                    active
                      ? "border-fpt-orange bg-fpt-orange"
                      : "border-slate-200 bg-white"
                  }`}
                >
                  <Text
                    className={`text-xs font-bold ${
                      active ? "text-white" : "text-slate-700"
                    }`}
                  >
                    {day.short}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
          {daySchedule.length ? (
            daySchedule.map((enrollment) => (
              <View key={enrollment._id} className="mb-3">
                <RoleTile
                  icon="time-outline"
                  title={
                    enrollment.class_id?.course_id?.name ||
                    enrollment.class_id?.class_name ||
                    "Lớp học"
                  }
                  subtitle={[
                    enrollment.class_id?.class_name || "",
                    formatWeekdaysLabel(enrollment.class_id?.days_of_week),
                    `${enrollment.class_id?.start_time || "—"} – ${enrollment.class_id?.end_time || "—"}`,
                    `Phòng ${enrollment.class_id?.room || "Chưa xếp"}`,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                  trailing={<FptBadge status={enrollment.status} size="sm" />}
                  onPress={() =>
                    enrollment.class_id?._id &&
                    router.push(
                      ("/(student)/class/" + enrollment.class_id._id) as never,
                    )
                  }
                />
              </View>
            ))
          ) : (
            <View className="mb-4 rounded-2xl border border-slate-100 bg-white p-4">
              <Text className="text-xs text-slate-500">
                Không có lịch học vào{" "}
                {WEEKDAY_OPTIONS.find((day) => day.value === selectedDay)
                  ?.label || selectedDay}
                .
              </Text>
            </View>
          )}
        </RoleSection>
      ) : (
        <FptEmptyState
          title="Chưa có lịch học"
          description="Lịch học sẽ xuất hiện sau khi bạn thanh toán đầy đủ học phí và được ghi nhận vào lớp."
          icon="calendar-outline"
        />
      )}
    </RoleScreen>
  );
}
