import React, { useCallback, useMemo, useState } from "react";
import { Text, TouchableOpacity, View } from "react-native";
import { useFocusEffect } from "expo-router";
import {
  createManagerRoom,
  deleteManagerRoom,
  fetchManagerRooms,
  managerErrorMessage,
  updateManagerRoom,
} from "@/api/manager";
import { IRoom } from "@/types/backend";
import {
  RoleHero,
  RoleScreen,
  RoleSection,
  RoleTile,
} from "@/components/common/RoleScreen";
import { FptButton } from "@/components/common/FptButton";
import { FptBadge } from "@/components/common/FptBadge";
import { FptEmptyState } from "@/components/common/FptEmptyState";
import FptErrorBanner from "@/components/common/FptErrorBanner";
import { FptInput } from "@/components/common/FptInput";
import { FptLoading } from "@/components/common/FptLoading";
import { useAppSelector } from "@/redux/hooks";
import { canUse } from "@/utils/permissions";
import { confirmAction } from "@/utils/confirmAction";

type AvailabilityFilter = "ALL" | "AVAILABLE" | "OCCUPIED";

const filters: { value: AvailabilityFilter; label: string }[] = [
  { value: "ALL", label: "Tất cả" },
  { value: "AVAILABLE", label: "Còn trống" },
  { value: "OCCUPIED", label: "Đang sử dụng" },
];

export default function ManagerRooms() {
  const permissions = useAppSelector((state) => state.account.user.permissions);
  const canRead = canUse(permissions, "GET", "/api/v1/rooms");
  const canCreate = canUse(permissions, "POST", "/api/v1/rooms");
  const canEdit = canUse(permissions, "PATCH", "/api/v1/rooms/:id");
  const canDelete = canUse(permissions, "DELETE", "/api/v1/rooms/:id");

  const [rooms, setRooms] = useState<IRoom[]>([]);
  const [filter, setFilter] = useState<AvailabilityFilter>("ALL");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [formError, setFormError] = useState("");

  const [showCreate, setShowCreate] = useState(false);
  const [newName, setNewName] = useState("");

  const [selected, setSelected] = useState<IRoom>();
  const [isEditing, setIsEditing] = useState(false);
  const [draftName, setDraftName] = useState("");
  const [draftAvailable, setDraftAvailable] = useState(true);

  const load = useCallback(async () => {
    if (!canRead) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError("");
    try {
      const availability =
        filter === "ALL" ? undefined : filter === "AVAILABLE";
      const data = await fetchManagerRooms(1, availability);
      setRooms(data.result || []);
    } catch (reason) {
      setError(managerErrorMessage(reason));
    } finally {
      setLoading(false);
    }
  }, [canRead, filter]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  const visibleRooms = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return rooms;
    return rooms.filter((item) => item.name.toLowerCase().includes(q));
  }, [rooms, search]);

  const handleCreate = async () => {
    if (!canCreate || saving) return;
    const trimmed = newName.trim();
    if (!trimmed) {
      setFormError("Vui lòng nhập tên phòng học.");
      return;
    }
    setSaving(true);
    setFormError("");
    try {
      await createManagerRoom({ name: trimmed, isAvailable: true });
      setNewName("");
      setShowCreate(false);
      await load();
    } catch (reason) {
      setFormError(
        managerErrorMessage(reason, "Không thể tạo phòng học mới."),
      );
    } finally {
      setSaving(false);
    }
  };

  const openDetails = (room: IRoom) => {
    setSelected(room);
    setDraftName(room.name);
    setDraftAvailable(Boolean(room.isAvailable));
    setIsEditing(false);
    setFormError("");
  };

  const closeDetails = () => {
    if (saving) return;
    setSelected(undefined);
    setIsEditing(false);
    setFormError("");
  };

  const handleSave = async () => {
    if (!selected?._id || !canEdit || saving) return;
    const trimmed = draftName.trim();
    if (!trimmed) {
      setFormError("Tên phòng học không được để trống.");
      return;
    }
    setSaving(true);
    setFormError("");
    try {
      await updateManagerRoom(selected._id, {
        name: trimmed,
        isAvailable: draftAvailable,
      });
      setSelected({
        ...selected,
        name: trimmed,
        isAvailable: draftAvailable,
      });
      setIsEditing(false);
      await load();
    } catch (reason) {
      setFormError(
        managerErrorMessage(reason, "Không thể cập nhật phòng học."),
      );
    } finally {
      setSaving(false);
    }
  };

  const handleToggleAvailability = () => {
    if (!selected?._id || !canEdit || saving) return;
    const nextAvailable = !selected.isAvailable;
    confirmAction(
      nextAvailable ? "Đánh dấu phòng còn trống?" : "Đánh dấu đang sử dụng?",
      nextAvailable
        ? `Phòng ${selected.name} sẽ hiển thị trong danh sách phòng trống khi mở lớp.`
        : `Phòng ${selected.name} sẽ tạm ẩn khỏi danh sách phòng trống.`,
      nextAvailable ? "Còn trống" : "Đang sử dụng",
      () => {
        void (async () => {
          setSaving(true);
          setFormError("");
          try {
            await updateManagerRoom(selected._id!, {
              isAvailable: nextAvailable,
            });
            setSelected({ ...selected, isAvailable: nextAvailable });
            setDraftAvailable(nextAvailable);
            await load();
          } catch (reason) {
            setFormError(
              managerErrorMessage(
                reason,
                "Không thể cập nhật trạng thái phòng.",
              ),
            );
          } finally {
            setSaving(false);
          }
        })();
      },
    );
  };

  const handleDelete = () => {
    if (!selected?._id || !canDelete || saving) return;
    confirmAction(
      "Xóa phòng học?",
      `Bạn có chắc muốn xóa phòng ${selected.name}?`,
      "Xóa phòng",
      () => {
        void (async () => {
          setSaving(true);
          setFormError("");
          try {
            await deleteManagerRoom(selected._id!);
            closeDetails();
            await load();
          } catch (reason) {
            setFormError(
              managerErrorMessage(reason, "Không thể xóa phòng học."),
            );
          } finally {
            setSaving(false);
          }
        })();
      },
      true,
    );
  };

  return (
    <RoleScreen
      eyebrow="Quản lý cơ sở vật chất"
      title={selected ? `Phòng ${selected.name}` : "Phòng học"}
      subtitle={
        selected
          ? "Chi tiết và trạng thái sử dụng phòng"
          : "Danh sách phòng học và tình trạng trống"
      }
      refreshing={loading || saving}
      onRefresh={() => {
        if (!saving) {
          if (selected) closeDetails();
          void load();
        }
      }}
    >
      {!canRead ? (
        <FptEmptyState
          title="Chưa có quyền xem phòng học"
          description="Tài khoản chưa được cấp quyền truy cập danh sách phòng học."
          icon="lock-closed-outline"
        />
      ) : selected ? (
        <>
          <FptButton
            title="Quay lại danh sách"
            variant="ghost"
            disabled={saving}
            onPress={closeDetails}
            className="mb-4"
          />
          {formError ? (
            <Text
              accessibilityRole="alert"
              className="mb-3 text-sm text-red-700"
            >
              {formError}
            </Text>
          ) : null}
          <RoleHero
            eyebrow="Room management"
            title={`Phòng ${selected.name}`}
            description={
              selected.isAvailable
                ? "Trạng thái: Còn trống"
                : "Trạng thái: Đang sử dụng"
            }
          />
          {isEditing ? (
            <RoleSection title="Chỉnh sửa phòng học">
              <FptInput
                label="Tên phòng học *"
                value={draftName}
                onChangeText={setDraftName}
                editable={!saving}
                placeholder="Ví dụ: A105, C205"
              />
              <Text className="mb-2 mt-2 text-sm font-semibold text-slate-700">
                Tình trạng
              </Text>
              <View className="mb-4 flex-row gap-2">
                {[
                  { value: true, label: "Còn trống" },
                  { value: false, label: "Đang sử dụng" },
                ].map((opt) => (
                  <TouchableOpacity
                    key={String(opt.value)}
                    disabled={saving}
                    onPress={() => setDraftAvailable(opt.value)}
                    className={`min-h-[44px] flex-1 items-center justify-center rounded-xl border px-3 ${
                      draftAvailable === opt.value
                        ? "border-fpt-orange bg-orange-50"
                        : "border-slate-200 bg-white"
                    }`}
                  >
                    <Text className="text-xs font-semibold text-slate-800">
                      {opt.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
              <FptButton
                title="Lưu thay đổi"
                loading={saving}
                onPress={() => void handleSave()}
              />
              <FptButton
                title="Hủy chỉnh sửa"
                variant="ghost"
                className="mt-2"
                disabled={saving}
                onPress={() => {
                  setDraftName(selected.name);
                  setDraftAvailable(Boolean(selected.isAvailable));
                  setIsEditing(false);
                  setFormError("");
                }}
              />
            </RoleSection>
          ) : (
            <>
              <RoleSection title="Thông tin phòng học">
                <RoleTile
                  title="Tên phòng"
                  subtitle={selected.name}
                  icon="business-outline"
                />
                <RoleTile
                  title="Tình trạng"
                  subtitle={
                    selected.isAvailable ? "Còn trống" : "Đang sử dụng"
                  }
                  icon={
                    selected.isAvailable
                      ? "checkmark-circle-outline"
                      : "time-outline"
                  }
                  trailing={
                    <FptBadge
                      status={selected.isAvailable ? "ACTIVE" : "PENDING"}
                      label={selected.isAvailable ? "Trống" : "Bận"}
                      size="sm"
                    />
                  }
                />
              </RoleSection>
              {canEdit ? (
                <View className="gap-3">
                  <FptButton
                    title="Chỉnh sửa phòng học"
                    onPress={() => {
                      setFormError("");
                      setIsEditing(true);
                    }}
                  />
                  <FptButton
                    title={
                      selected.isAvailable
                        ? "Đánh dấu đang sử dụng"
                        : "Đánh dấu còn trống"
                    }
                    variant="secondary"
                    loading={saving}
                    onPress={handleToggleAvailability}
                  />
                </View>
              ) : null}
              {canDelete ? (
                <FptButton
                  title="Xóa phòng học"
                  variant="danger"
                  className="mt-3"
                  loading={saving}
                  onPress={handleDelete}
                />
              ) : null}
            </>
          )}
        </>
      ) : (
        <>
          <RoleHero
            eyebrow="Phòng học"
            title="Quản lý phòng học"
            description="Theo dõi phòng trống để phân bổ cho các lớp học mới"
          />
          {canCreate ? (
            <FptButton
              title={showCreate ? "Đóng biểu mẫu" : "Thêm phòng học mới"}
              variant={showCreate ? "ghost" : "primary"}
              className="mb-4"
              onPress={() => {
                setShowCreate((prev) => !prev);
                setFormError("");
              }}
            />
          ) : null}
          {showCreate && canCreate ? (
            <RoleSection title="Tạo phòng học mới">
              <FptInput
                label="Tên phòng học *"
                value={newName}
                onChangeText={setNewName}
                editable={!saving}
                placeholder="Ví dụ: A105, B202, C301"
              />
              {formError ? (
                <Text
                  accessibilityRole="alert"
                  className="mb-3 text-sm text-red-700"
                >
                  {formError}
                </Text>
              ) : null}
              <FptButton
                title="Lưu phòng học"
                loading={saving}
                onPress={() => void handleCreate()}
              />
            </RoleSection>
          ) : null}

          <FptInput
            label="Tìm phòng học"
            value={search}
            onChangeText={setSearch}
            placeholder="Nhập tên phòng..."
          />

          <View className="mb-4 flex-row flex-wrap gap-2">
            {filters.map((item) => (
              <TouchableOpacity
                key={item.value}
                onPress={() => setFilter(item.value)}
                className={`min-h-[40px] justify-center rounded-full border px-4 ${
                  filter === item.value
                    ? "border-fpt-orange bg-orange-50"
                    : "border-slate-200 bg-white"
                }`}
              >
                <Text className="text-xs font-semibold text-slate-700">
                  {item.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {error ? (
            <FptErrorBanner message={error} onRetry={() => void load()} />
          ) : loading ? (
            <FptLoading message="Đang tải danh sách phòng học..." />
          ) : !visibleRooms.length ? (
            <FptEmptyState
              title="Chưa có phòng học"
              description="Hãy thêm phòng học mới để sử dụng khi mở lớp."
              icon="business-outline"
            />
          ) : (
            <RoleSection title={`Danh sách phòng (${visibleRooms.length})`}>
              {visibleRooms.map((room) => (
                <RoleTile
                  key={room._id || room.name}
                  title={`Phòng ${room.name}`}
                  subtitle={
                    room.isAvailable
                      ? "Sẵn sàng phân bổ cho lớp học"
                      : "Đang được lớp học sử dụng"
                  }
                  icon="business-outline"
                  trailing={
                    <FptBadge
                      status={room.isAvailable ? "ACTIVE" : "PENDING"}
                      label={room.isAvailable ? "Còn trống" : "Đang dùng"}
                      size="sm"
                    />
                  }
                  onPress={() => openDetails(room)}
                />
              ))}
            </RoleSection>
          )}
        </>
      )}
    </RoleScreen>
  );
}
