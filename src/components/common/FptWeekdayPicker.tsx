import React from "react";
import { Text, TouchableOpacity, View } from "react-native";

export const WEEKDAY_OPTIONS: { value: string; short: string; label: string }[] = [
  { value: "Monday", short: "T2", label: "Thứ 2" },
  { value: "Tuesday", short: "T3", label: "Thứ 3" },
  { value: "Wednesday", short: "T4", label: "Thứ 4" },
  { value: "Thursday", short: "T5", label: "Thứ 5" },
  { value: "Friday", short: "T6", label: "Thứ 6" },
  { value: "Saturday", short: "T7", label: "Thứ 7" },
  { value: "Sunday", short: "CN", label: "Chủ nhật" },
];

const PRESETS: { label: string; days: string[] }[] = [
  { label: "Thứ 2 - 4 - 6", days: ["Monday", "Wednesday", "Friday"] },
  { label: "Thứ 3 - 5 - 7", days: ["Tuesday", "Thursday", "Saturday"] },
  { label: "T7 - CN", days: ["Saturday", "Sunday"] },
];

export const formatWeekdaysLabel = (days?: string[]): string => {
  if (!days || !days.length) return "Chưa chọn thứ";
  const order = WEEKDAY_OPTIONS.map((item) => item.value);
  const sorted = [...days].sort((a, b) => order.indexOf(a) - order.indexOf(b));
  return sorted
    .map((day) => WEEKDAY_OPTIONS.find((item) => item.value === day)?.short || day)
    .join(", ");
};

export interface FptWeekdayPickerProps {
  label?: string;
  value: string[];
  onChange: (days: string[]) => void;
  disabled?: boolean;
}

export const FptWeekdayPicker: React.FC<FptWeekdayPickerProps> = ({
  label = "Lịch học trong tuần",
  value,
  onChange,
  disabled = false,
}) => {
  const toggleDay = (day: string) => {
    const exists = value.includes(day);
    const next = exists ? value.filter((item) => item !== day) : [...value, day];
    const order = WEEKDAY_OPTIONS.map((item) => item.value);
    next.sort((a, b) => order.indexOf(a) - order.indexOf(b));
    onChange(next);
  };

  return (
    <View className="mb-4 w-full">
      {label ? (
        <Text className="mb-1.5 text-sm font-medium text-slate-700">
          {label}
        </Text>
      ) : null}

      <View className="mb-2 flex-row flex-wrap gap-2">
        {PRESETS.map((preset) => {
          const isMatch =
            preset.days.length === value.length &&
            preset.days.every((day) => value.includes(day));
          return (
            <TouchableOpacity
              key={preset.label}
              accessibilityRole="button"
              disabled={disabled}
              onPress={() => onChange([...preset.days])}
              className={`rounded-lg border px-2.5 py-1.5 ${
                isMatch
                  ? "border-fpt-blue bg-blue-50"
                  : "border-slate-200 bg-slate-50"
              } ${disabled ? "opacity-50" : ""}`}
            >
              <Text
                className={`text-xs font-semibold ${
                  isMatch ? "text-fpt-blue" : "text-slate-600"
                }`}
              >
                {preset.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <View className="flex-row flex-wrap gap-2">
        {WEEKDAY_OPTIONS.map((day) => {
          const selected = value.includes(day.value);
          return (
            <TouchableOpacity
              key={day.value}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              disabled={disabled}
              onPress={() => toggleDay(day.value)}
              className={`min-h-[40px] min-w-[44px] items-center justify-center rounded-xl border px-3 ${
                selected
                  ? "border-fpt-orange bg-fpt-orange"
                  : "border-slate-200 bg-white"
              } ${disabled ? "opacity-50" : ""}`}
            >
              <Text
                className={`text-xs font-bold ${
                  selected ? "text-white" : "text-slate-700"
                }`}
              >
                {day.short}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
};

export default FptWeekdayPicker;
