import { LearningAssistant } from "@/components/common/LearningAssistant";
import React, { useCallback, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import { fetchStudentQuizzes, StudentQuiz } from "@/api/quizzes";
import { useAppSelector } from "@/redux/hooks";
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
  FptButton,
  FptSegmentedControl,
} from "@/components/common";
import FptErrorBanner from "@/components/common/FptErrorBanner";
import {
  getEnrollmentIdFromInvoice,
  isEnrollmentScheduleVisible,
} from "@/utils/enrollments";

const shortcuts = [
  { label: "Lịch học", icon: "calendar-outline", href: "/(student)/(tabs)/schedule" },
  { label: "Học phí", icon: "receipt-outline", href: "/(student)/(tabs)/invoices" },
  { label: "Tin nhắn", icon: "chatbubbles-outline", href: "/(common)/chat" },
] as const;

export default function StudentHome() {
  const router = useRouter();
  const [quizzes, setQuizzes] = useState<StudentQuiz[]>([]);
  const [quizError, setQuizError] = useState(false);
  const [filter, setFilter] = useState<"pending" | "done">("pending");
  const [expanded, setExpanded] = useState(false);
  const pending = quizzes.filter(item => item.score == null);
  const submitted = quizzes.filter(item => item.score != null);
  const visible = filter === "pending" ? pending : submitted;
  const { user } = useAppSelector((s) => s.account);
  const [enrollments, setEnrollments] = useState<IPortalEnrollment[]>([]),
    [invoices, setInvoices] = useState<IPortalInvoice[]>([]),
    [busy, setBusy] = useState(true),
    [error, setError] = useState("");
  const load = useCallback(async () => {
    setBusy(true);
    setError("");
    try {
      const [a, b, quizResult] = await Promise.allSettled([
        callFetchMyEnrollments(),
        callFetchMyInvoices(),
        fetchStudentQuizzes(),
      ]);
      setQuizError(quizResult.status === "rejected");
      setQuizzes(quizResult.status === "fulfilled" ? quizResult.value : []);
      setEnrollments(a.status === "fulfilled" && Array.isArray(a.value.data) ? a.value.data : []);
      setInvoices(b.status === "fulfilled" && Array.isArray(b.value.data) ? b.value.data : []);
      if (a.status === "rejected" || b.status === "rejected")
        setError("Chưa tải được đầy đủ lớp học và học phí. Vui lòng thử lại.");
    } finally {
      setBusy(false);
    }
  }, []);
  useFocusEffect(useCallback(() => {
    void load();
  }, [load]));
  const paidEnrollmentIds = new Set(
    invoices
      .filter((invoice) => invoice.status?.toUpperCase() === "PAID")
      .map((invoice) => getEnrollmentIdFromInvoice(invoice.enrollment_id))
      .filter((id): id is string => !!id),
  );
  const active = enrollments.filter((e) =>
    isEnrollmentScheduleVisible(e.status, e._id, paidEnrollmentIds),
  );
  const openInvoices = invoices.filter(row => !["PAID", "CANCELLED"].includes(row.status?.toUpperCase() || "")).length;
  return (
    <RoleScreen
      eyebrow="Học viên"
      title="Học tập"
      subtitle={user.name ? "Chào " + user.name : undefined}
      refreshing={busy}
      onRefresh={() => void load()}
    >
      {error ? (
        <FptErrorBanner message={error} onRetry={() => void load()} />
      ) : null}
      {busy && !enrollments.length ? <FptLoading fullScreen={false} /> : null}
      <LearningAssistant student />
      <View className="mb-5 flex-row gap-2">
        {shortcuts.map(item => (
          <Pressable key={item.href} accessibilityRole="button" onPress={() => router.push(item.href)}
            className="min-h-[72px] flex-1 items-center justify-center gap-1.5 rounded-2xl border border-blue-100 bg-blue-50 p-2 active:bg-blue-100">
            <Ionicons name={item.icon} size={20} color="#0050B3" />
            <Text className="text-center text-xs font-semibold text-fpt-blue">{item.label}{item.label === "Học phí" && openInvoices ? " (" + openInvoices + ")" : ""}</Text>
          </Pressable>
        ))}
      </View>
      <RoleSection title="Bài kiểm tra">
        <FptSegmentedControl value={filter} onChange={value => { setFilter(value); setExpanded(false); }}
          options={[
            { value: "pending", label: `Chưa làm (${pending.length})` },
            { value: "done", label: `Đã nộp (${submitted.length})` },
          ]} />
        {quizError ? <FptErrorBanner message="Không tải được bài kiểm tra." onRetry={() => void load()} /> :
          !visible.length && !busy ? <Text className="text-sm leading-5 text-slate-600">
            {filter === "done" ? "Chưa có bài đã nộp." : submitted.length ? "Bạn đã hoàn thành tất cả bài kiểm tra." :
              "Bài kiểm tra sẽ hiện ở đây khi giảng viên công bố cho lớp đã thanh toán học phí."}
          </Text> : null}
        {(expanded ? visible : visible.slice(0, 3)).map(quiz => (
          <RoleTile key={quiz._id} title={quiz.title} subtitle={quiz.className} icon="clipboard-outline"
            trailing={<Text className="ml-2 font-bold text-fpt-blue">{quiz.score == null ? "Làm bài" : `${quiz.score}% ›`}</Text>}
            onPress={() => router.push({ pathname: "/(common)/class-quizzes/[id]", params: { id: quiz.classId, quizId: quiz._id } })} />
        ))}
        {visible.length > 3 ? <FptButton title={expanded ? "Thu gọn" : "Xem tất cả bài kiểm tra"} variant="ghost"
          onPress={() => setExpanded(!expanded)} /> : null}
      </RoleSection>
      <RoleSection title={`Lớp đang học (${active.length})`}>
        {active.map((e) => (
          <RoleTile
            key={e._id}
            icon="school-outline"
            title={
              e.class_id?.course_id?.name || e.class_id?.class_name || "Lớp học"
            }
            subtitle={[e.class_id?.class_name, e.class_id?.room ? "Phòng " + e.class_id.room : undefined].filter(Boolean).join(" · ")}
            trailing={<FptBadge status={e.status} size="sm" />}
            onPress={() =>
              e.class_id?._id &&
              router.push(("/(student)/class/" + e.class_id._id) as never)
            }
          />
        ))}
        {!active.length && !busy && !error ? (
          <FptEmptyState
            title="Chưa có lịch học"
            description="Thời khóa biểu sẽ hiển thị sau khi học phí được thanh toán đầy đủ."
          />
        ) : null}
      </RoleSection>
      <FptButton
        title="Đăng ký khóa học"
        onPress={() => router.push("/(student)/(tabs)/courses")}
      />
      <View className="mt-5">
        <RoleSection title="Dịch vụ học viên">
          <RoleTile title="Hồ sơ năng lực" icon="ribbon-outline" onPress={() => router.push("/(student)/skills")} />
          <RoleTile title="Chuyển lớp" icon="swap-horizontal-outline" onPress={() => router.push("/(common)/class-transfers")} />
          <RoleTile title="Yêu cầu tư vấn của tôi" icon="chatbox-outline" onPress={() => router.push("/(common)/consultations")} />
        </RoleSection>
      </View>
    </RoleScreen>
  );
}
