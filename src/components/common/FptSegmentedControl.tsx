import { Pressable, Text, View } from 'react-native';

export function FptSegmentedControl<Value extends string>({ options, value, onChange }: {
    options: readonly { value: Value; label: string }[];
    value: Value;
    onChange: (value: Value) => void;
}) {
    return (
        <View accessibilityRole="tablist" className="mb-4 flex-row gap-1 rounded-2xl border border-slate-200 bg-slate-100 p-1">
            {options.map(option => {
                const selected = option.value === value;
                return (
                    <Pressable key={option.value} accessibilityRole="tab" accessibilityState={{ selected }}
                        onPress={() => onChange(option.value)}
                        className={`min-h-[44px] flex-1 items-center justify-center rounded-xl border px-1 py-2 ${selected ? 'border-slate-200 bg-white' : 'border-transparent active:bg-slate-200'}`}>
                        <Text className={`text-center text-sm font-semibold ${selected ? 'text-fpt-blue' : 'text-slate-600'}`}>{option.label}</Text>
                    </Pressable>
                );
            })}
        </View>
    );
}
