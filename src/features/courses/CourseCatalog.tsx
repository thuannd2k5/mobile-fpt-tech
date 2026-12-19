import React, { useCallback, useEffect, useState } from "react";
import { Text, View } from "react-native";
import { useRouter } from "expo-router";
import { callFetchCourse, callFetchMyEnrollments } from "@/api";
import { ICourse, IPortalEnrollment } from "@/types/backend";
import {
  RoleScreen,
  RoleHero,
  RoleSection,
  RoleTile,
} from "@/components/common/RoleScreen";
import {
  FptInput,
  FptLoading,
  FptEmptyState,
  FptButton,
  formatWeekdaysLabel,
} from "@/components/common";
import FptErrorBanner from "@/components/common/FptErrorBanner";
export default function CourseCatalog({
  discovery = false,
}: {
  discovery?: boolean;
}) {
  const router = useRouter();
  const [courses, setCourses] = useState<ICourse[]>([]),
    [enrollments, setEnrollments] = useState<IPortalEnrollment[]>([]),
    [showRegistrationOptions, setShowRegistrationOptions] = useState(discovery),
    [query, setQuery] = useState(""),
    [error, setError] = useState(""),
    [loading, setLoading] = useState(true),
    [page, setPage] = useState(1),
    [pages, setPages] = useState(1);
  const load = useCallback(async (next = 1) => {
    setLoading(true);
    setError("");
    try {
      const res = await callFetchCourse("current=" + next + "&pageSize=30");
      setCourses((old) =>
        next === 1
          ? res.data?.result || []
          : [...old, ...(res.data?.result || [])],
      );
      setPage(next);
      setPages(res.data?.meta.pages || 1);
    } catch {
      setError("Không thể tải khóa học. Vui lòng thử lại.");
    } finally {
      setLoading(false);
    }
  }, []);
  const loadEnrollments = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await callFetchMyEnrollments();
      setEnrollments(
        (response.data || []).filter(
          (enrollment) => enrollment.status?.toUpperCase() !== "CANCELLED",
        ),
      );
    } catch {
      setError("Không thể tải khóa học đã đăng ký. Vui lòng thử lại.");
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    if (discovery || showRegistrationOptions) void load();
    else void loadEnrollments();
  }, [discovery, load, loadEnrollments, showRegistrationOptions]);
  const filtered = courses.filter(
    (course) =>
      course.status?.toUpperCase() !== "INACTIVE" &&
      `${course.name} ${course.level || ""} ${course.duration || ""}`
        .toLowerCase()
        .includes(query.toLowerCase().trim()),
  );
  const showCourseOptions = discovery || showRegistrationOptions;
  const refresh = () => {
    if (showCourseOptions) void load();
    else void loadEnrollments();
  };
  return (
    <RoleScreen
      eyebrow={discovery ? "Khám phá · Tài khoản mới" : "Học viên · Khóa học"}
      title={
        discovery
          ? "Bắt đầu từ đam mê"
          : showRegistrationOptions
            ? "Đăng ký khóa học"
            : "Khóa học đã đăng ký"
      }
      subtitle={
        discovery || showRegistrationOptions
          ? "Chọn khóa học rồi chọn lớp còn chỗ phù hợp."
          : "Theo dõi các khóa học bạn đã ghi danh."
      }
      refreshing={loading}
      onRefresh={refresh}
    >
      <FptButton title="Tìm lớp với AI" className="mb-3" onPress={() => router.push("/(common)/course-advice")} />
      <FptButton title="Danh sách chờ của tôi" variant="outline" className="mb-3"
        onPress={() => router.push("/(common)/waitlist")} />
      {discovery || showRegistrationOptions ? (
        <RoleHero
          eyebrow="COURSE DISCOVERY"
          title={"Tương lai bắt đầu\ntừ khóa học đầu tiên."}
          description="Khám phá chương trình và chọn lớp để ghi danh."
        />
      ) : null}
      {!discovery && showRegistrationOptions ? (
        <FptButton
          title="Quay lại khóa học đã đăng ký"
          variant="ghost"
          className="mb-3"
          onPress={() => {
            setShowRegistrationOptions(false);
            setQuery("");
          }}
        />
      ) : null}
      {!discovery && !showRegistrationOptions ? (
        <>
          {error ? <FptErrorBanner message={error} onRetry={refresh} /> : null}
          {loading && !enrollments.length ? (
            <FptLoading fullScreen={false} />
          ) : (
            <RoleSection title={`${enrollments.length} khóa học`}>
              {enrollments.map((enrollment) => {
                const course = enrollment.class_id?.course_id;
                const className = enrollment.class_id?.class_name || "Lớp học";
                return (
                  <RoleTile
                    key={enrollment._id}
                    icon="book-outline"
                    title={course?.name || className}
                    subtitle={[
                      className,
                      enrollment.class_id?.days_of_week?.length
                        ? formatWeekdaysLabel(enrollment.class_id.days_of_week)
                        : "",
                      enrollment.class_id?.start_time ||
                      enrollment.class_id?.end_time
                        ? `${enrollment.class_id?.start_time || "—"} – ${enrollment.class_id?.end_time || "—"}`
                        : "",
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                    trailing={
                      <Text className="text-xs font-semibold text-slate-600">
                        {enrollment.status === "STUDYING"
                          ? "Đang học"
                          : "Chưa hoàn tất học phí"}
                      </Text>
                    }
                  />
                );
              })}
              {!enrollments.length && !error ? (
                <FptEmptyState
                  title="Bạn chưa đăng ký khóa học"
                  description="Bấm nút bên dưới để xem khóa học và lớp hiện có."
                />
              ) : null}
            </RoleSection>
          )}
          <FptButton
            title="Đăng ký khóa học"
            onPress={() => setShowRegistrationOptions(true)}
          />
        </>
      ) : null}
      {showCourseOptions ? (
        <>
          <FptInput
            placeholder="Tìm khóa học…"
            accessibilityLabel="Tìm khóa học"
            value={query}
            onChangeText={setQuery}
          />
          {error ? (
            <FptErrorBanner message={error} onRetry={() => void load()} />
          ) : null}
          {loading && !courses.length ? (
            <FptLoading fullScreen={false} />
          ) : (
            <RoleSection title="Khóa học hiện có">
              {filtered.map((c) => (
                <RoleTile
                  key={c._id}
                  icon="book-outline"
                  title={c.name}
                  subtitle={
                    (c.level || "Lộ trình thực hành") +
                    " · " +
                    Number(c.price || 0).toLocaleString("vi-VN") +
                    " đ"
                  }
                  onPress={() =>
                    router.push(
                      ((discovery ? "/(explore)" : "/(student)") +
                        "/course/" +
                        c._id) as never,
                    )
                  }
                />
              ))}
              {!filtered.length && !error ? (
                <FptEmptyState
                  title="Chưa tìm thấy khóa học"
                  description="Thử từ khóa khác hoặc quay lại sau."
                />
              ) : null}
            </RoleSection>
          )}
          {page < pages ? (
            <FptButton
              title="Tải thêm khóa học"
              loading={loading}
              onPress={() => void load(page + 1)}
            />
          ) : null}
          {discovery ? (
            <View className="mt-4">
              <FptButton
                title="Đăng ký tư vấn lộ trình"
                onPress={() =>
                  router.push("/(explore)/(tabs)/consultation" as never)
                }
              />
              <Text className="mt-3 text-xs leading-5 text-slate-500">
                Sau lần ghi danh đầu tiên, bạn sẽ có không gian học viên riêng
                để theo dõi lớp và học phí.
              </Text>
            </View>
          ) : null}
        </>
      ) : null}
    </RoleScreen>
  );
}
