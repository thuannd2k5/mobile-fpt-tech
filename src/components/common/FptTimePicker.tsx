import React, { useEffect, useState } from "react";
import { Modal, ScrollView, Text, TouchableOpacity, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { FptButton } from "./FptButton";

export interface FptTimePickerProps {
  label?: string;
  value: string;
  onChange: (time: string) => void;
  placeholder?: string;
  disabled?: boolean;
  quickTimes?: string[];
}

const DEFAULT_QUICK_TIMES = [
  "07:30",
  "08:00",
  "09:30",
  "10:00",
  "11:30",
  "13:30",
  "14:00",
  "15:30",
  "16:00",
  "17:30",
  "18:00",
  "19:30",
  "20:00",
  "21:00",
];

const HOURS = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, "0"));
const MINUTES = Array.from({ length: 12 }, (_, i) =>
  String(i * 5).padStart(2, "0"),
);

const parseTime = (value: string): [string, string] => {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec((value || "").trim());
  if (match) return [match[1], match[2]];
  return ["08", "00"];
};

export const FptTimePicker: React.FC<FptTimePickerProps> = ({
  label,
  value,
  onChange,
  placeholder = "Chọn giờ (HH:mm)",
  disabled = false,
  quickTimes = DEFAULT_QUICK_TIMES,
}) => {
  const [visible, setVisible] = useState(false);
  const [hour, setHour] = useState("08");
  const [minute, setMinute] = useState("00");

  useEffect(() => {
    if (visible) {
      const [h, m] = parseTime(value);
      setHour(h);
      setMinute(m);
    }
  }, [visible, value]);

  const confirm = () => {
    onChange(`${hour}:${minute}`);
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
          {value || placeholder}
        </Text>
        <Ionicons name="time-outline" size={20} color="#64748B" />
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
                {label ? label.replace(/\s*\*$/, "") : "Chọn thời gian"}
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
              Chọn nhanh (1 chạm)
            </Text>
            <View className="mb-4 flex-row flex-wrap gap-2">
              {quickTimes.map((slot) => {
                const selected = value === slot;
                return (
                  <TouchableOpacity
                    key={slot}
                    accessibilityRole="button"
                    onPress={() => {
                      onChange(slot);
                      setVisible(false);
                    }}
                    className={`rounded-xl border px-3 py-2 ${
                      selected
                        ? "border-fpt-orange bg-orange-50"
                        : "border-slate-200 bg-slate-50"
                    }`}
                  >
                    <Text
                      className={`text-xs font-semibold ${
                        selected ? "text-fpt-orange" : "text-slate-700"
                      }`}
                    >
                      {slot}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
              Hoặc chọn giờ & phút
            </Text>
            <View className="mb-4 flex-row gap-3" style={{ height: 190 }}>
              <View className="flex-1 rounded-2xl border border-slate-200 bg-slate-50 p-2">
                <Text className="mb-1 text-center text-xs font-semibold text-slate-500">
                  Giờ
                </Text>
                <ScrollView showsVerticalScrollIndicator={false}>
                  {HOURS.map((h) => {
                    const active = hour === h;
                    return (
                      <TouchableOpacity
                        key={h}
                        onPress={() => setHour(h)}
                        className={`mb-1 items-center rounded-xl py-2 ${
                          active ? "bg-fpt-orange" : ""
                        }`}
                      >
                        <Text
                          className={`text-sm font-semibold ${
                            active ? "text-white" : "text-slate-700"
                          }`}
                        >
                          {h} giờ
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              </View>

              <View className="flex-1 rounded-2xl border border-slate-200 bg-slate-50 p-2">
                <Text className="mb-1 text-center text-xs font-semibold text-slate-500">
                  Phút
                </Text>
                <ScrollView showsVerticalScrollIndicator={false}>
                  {MINUTES.map((m) => {
                    const active = minute === m;
                    return (
                      <TouchableOpacity
                        key={m}
                        onPress={() => setMinute(m)}
                        className={`mb-1 items-center rounded-xl py-2 ${
                          active ? "bg-fpt-orange" : ""
                        }`}
                      >
                        <Text
                          className={`text-sm font-semibold ${
                            active ? "text-white" : "text-slate-700"
                          }`}
                        >
                          {m} phút
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              </View>
            </View>

            <FptButton title={`Xác nhận ${hour}:${minute}`} onPress={confirm} />
          </View>
        </View>
      </Modal>
    </View>
  );
};

export default FptTimePicker;
