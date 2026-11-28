import React, { useEffect, useMemo, useState } from "react";
import { Modal, ScrollView, Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import dayjs from "dayjs";
import { FptButton } from "./FptButton";

export interface FptDatePickerProps {
  label?: string;
  value: string; // YYYY-MM-DD
  onChange: (date: string) => void;
  placeholder?: string;
  disabled?: boolean;
  /** Optional base date (YYYY-MM-DD) for +1/+3/+6 month quick buttons */
  quickBaseDate?: string;
  showDurationPresets?: boolean;
}

const parseDate = (value: string): [number, number, number] => {
  const parsed = dayjs(value, "YYYY-MM-DD", true);
  const d = parsed.isValid() ? parsed : dayjs();
  return [d.year(), d.month() + 1, d.date()];
};

export const formatDateVi = (value?: string): string => {
  if (!value) return "";
  const parsed = dayjs(value);
  return parsed.isValid() ? parsed.format("DD/MM/YYYY") : value;
};

export const FptDatePicker: React.FC<FptDatePickerProps> = ({
  label,
  value,
  onChange,
  placeholder = "Chọn ngày (DD/MM/YYYY)",
  disabled = false,
  quickBaseDate,
  showDurationPresets = false,
}) => {
  const [visible, setVisible] = useState(false);
  const [year, setYear] = useState(() => dayjs().year());
  const [month, setMonth] = useState(() => dayjs().month() + 1);
  const [day, setDay] = useState(() => dayjs().date());

  useEffect(() => {
    if (visible) {
      const [y, m, d] = parseDate(value);
      setYear(y);
      setMonth(m);
      setDay(d);
    }
  }, [visible, value]);

  const years = useMemo(() => {
    const current = dayjs().year();
    return Array.from({ length: 6 }, (_, i) => current - 1 + i);
  }, []);

  const months = useMemo(() => Array.from({ length: 12 }, (_, i) => i + 1), []);

  const daysInMonth = useMemo(() => {
    const count = dayjs(`${year}-${String(month).padStart(2, "0")}-01`).daysInMonth();
    return Array.from({ length: count }, (_, i) => i + 1);
  }, [year, month]);

  const safeDay = Math.min(day, daysInMonth.length);
  const formattedPreview = `${String(safeDay).padStart(2, "0")}/${String(month).padStart(2, "0")}/${year}`;
  const isoPreview = `${year}-${String(month).padStart(2, "0")}-${String(safeDay).padStart(2, "0")}`;

  const applyPreset = (monthsToAdd: number) => {
    const base =
      quickBaseDate && dayjs(quickBaseDate).isValid()
        ? dayjs(quickBaseDate)
        : dayjs();
    const target = monthsToAdd === 0 ? dayjs() : base.add(monthsToAdd, "month");
    onChange(target.format("YYYY-MM-DD"));
    setVisible(false);
  };

  return (
    <View className="mb-4 w-full">
      {label ? (
        <Text className="mb-1.5 text-sm font-medium text-slate-700">
          {label}
        </Text>
      ) : null}

      <TouchableOpacity
        accessibilityRole="button"
        accessibilityLabel={label || placeholder}
        disabled={disabled}
        onPress={() => setVisible(true)}
        className={`flex-row items-center justify-between rounded-xl border border-slate-200 bg-white px-3.5 py-3 ${disabled ? "opacity-50" : ""}`}
      >
        <Text
          className={`text-base ${value ? "font-medium text-slate-900" : "text-slate-400"}`}
        >
          {value ? formatDateVi(value) : placeholder}
        </Text>
        <Ionicons name="calendar-outline" size={20} color="#64748B" />
      </TouchableOpacity>

      <Modal
        visible={visible}
        transparent
        animationType="slide"
        onRequestClose={() => setVisible(false)}
      >
        <View className="flex-1 justify-end bg-black/50">
          <View className="max-h-[85%] rounded-t-3xl bg-white p-5">
            <View className="mb-3 flex-row items-center justify-between">
              <Text className="text-lg font-bold text-slate-900">
                {label ? label.replace(/\s*\*$/, "") : "Chọn ngày"}
              </Text>
              <TouchableOpacity
                accessibilityRole="button"
                onPress={() => setVisible(false)}
                className="rounded-full bg-slate-100 px-3 py-1.5"
              >
                <Text className="text-xs font-semibold text-slate-600">
                  Đóng
                </Text>
              </TouchableOpacity>
            </View>

            <Text className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
              Chọn nhanh
            </Text>
            <View className="mb-4 flex-row flex-wrap gap-2">
              <TouchableOpacity
                onPress={() => applyPreset(0)}
                className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2"
              >
                <Text className="text-xs font-semibold text-slate-700">
                  Hôm nay
                </Text>
              </TouchableOpacity>
              {showDurationPresets ? (
                <>
                  {[1, 3, 6].map((m) => (
                    <TouchableOpacity
                      key={m}
                      onPress={() => applyPreset(m)}
                      className="rounded-xl border border-fpt-orange bg-orange-50 px-3 py-2"
                    >
                      <Text className="text-xs font-semibold text-fpt-orange">
                        +{m} tháng
                      </Text>
                    </TouchableOpacity>
                  ))}
                </>
              ) : null}
            </View>

            <Text className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
              Hoặc chọn ngày cụ thể
            </Text>
            <View className="mb-4 flex-row gap-2" style={{ height: 190 }}>
              <View className="flex-1 rounded-2xl border border-slate-200 bg-slate-50 p-2">
                <Text className="mb-1 text-center text-xs font-semibold text-slate-500">
                  Ngày
                </Text>
                <ScrollView showsVerticalScrollIndicator={false}>
                  {daysInMonth.map((d) => {
                    const active = safeDay === d;
                    return (
                      <TouchableOpacity
                        key={d}
                        onPress={() => setDay(d)}
                        className={`mb-1 items-center rounded-xl py-2 ${active ? "bg-fpt-orange" : ""}`}
                      >
                        <Text
                          className={`text-sm font-semibold ${active ? "text-white" : "text-slate-700"}`}
                        >
                          {String(d).padStart(2, "0")}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              </View>

              <View className="flex-1 rounded-2xl border border-slate-200 bg-slate-50 p-2">
                <Text className="mb-1 text-center text-xs font-semibold text-slate-500">
                  Tháng
                </Text>
                <ScrollView showsVerticalScrollIndicator={false}>
                  {months.map((m) => {
                    const active = month === m;
                    return (
                      <TouchableOpacity
                        key={m}
                        onPress={() => setMonth(m)}
                        className={`mb-1 items-center rounded-xl py-2 ${active ? "bg-fpt-orange" : ""}`}
                      >
                        <Text
                          className={`text-sm font-semibold ${active ? "text-white" : "text-slate-700"}`}
                        >
                          Th {m}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              </View>

              <View className="flex-1 rounded-2xl border border-slate-200 bg-slate-50 p-2">
                <Text className="mb-1 text-center text-xs font-semibold text-slate-500">
                  Năm
                </Text>
                <ScrollView showsVerticalScrollIndicator={false}>
                  {years.map((y) => {
                    const active = year === y;
                    return (
                      <TouchableOpacity
                        key={y}
                        onPress={() => setYear(y)}
                        className={`mb-1 items-center rounded-xl py-2 ${active ? "bg-fpt-orange" : ""}`}
                      >
                        <Text
                          className={`text-sm font-semibold ${active ? "text-white" : "text-slate-700"}`}
                        >
                          {y}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              </View>
            </View>

            <FptButton
              title={`Xác nhận ${formattedPreview}`}
              onPress={() => {
                onChange(isoPreview);
                setVisible(false);
              }}
            />
          </View>
        </View>
      </Modal>
    </View>
  );
};

export default FptDatePicker;
