import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

export function LearningAssistant({ student = false }: { student?: boolean }) {
    const router = useRouter();
    return (
        <View className="mb-5 overflow-hidden rounded-3xl border border-blue-100 bg-white">
            <Pressable accessibilityRole="button"
                onPress={() => router.push(student ? '/(student)/study-plan' : '/(common)/course-advice')}
                className="overflow-hidden bg-fpt-blue px-4 py-4 active:opacity-90">
                <View pointerEvents="none" className="absolute -right-12 -top-12 h-44 w-44 rounded-full border-[22px] border-blue-400/20" />
                <View className="flex-row items-center gap-2">
                    <Ionicons name="sparkles" size={16} color="#FFCA86" />
                    <Text className="text-xs font-bold tracking-widest text-blue-100">TRỢ LÝ AI</Text>
                </View>
                <View className="mt-2 flex-row items-center gap-3">
                    <View className="flex-1">
                        <Text className="text-xl font-bold text-white">{student ? 'Kế hoạch ôn tập' : 'Tìm lớp với AI'}</Text>
                        <Text className="mt-1 text-sm leading-5 text-blue-50">
                            {student ? 'Ôn lại câu sai và kỹ năng cần rèn trong tuần.' : 'Nhập môn học, lịch rảnh và ngân sách để tìm lớp phù hợp.'}
                        </Text>
                    </View>
                    <View className="h-10 w-10 items-center justify-center rounded-full bg-white">
                        <Ionicons name="arrow-forward" size={21} color="#0050B3" />
                    </View>
                </View>
            </Pressable>
            <View className="flex-row items-center px-2">
                <Pressable accessibilityRole="button" onPress={() => router.push('/(common)/policy-help')}
                    className="min-h-[54px] flex-1 flex-row items-center justify-center gap-2 p-2">
                    <Ionicons name="reader-outline" size={18} color="#0050B3" />
                    <Text className="shrink text-sm font-semibold text-slate-800">Hỏi đáp quy chế</Text>
                </Pressable>
                <View className="h-5 w-px bg-slate-200" />
                <Pressable accessibilityRole="button" onPress={() => router.push(student ? '/(common)/course-advice' : '/(explore)/(tabs)/consultation')}
                    className="min-h-[54px] flex-1 flex-row items-center justify-center gap-2 p-2">
                    <Ionicons name={student ? 'search-outline' : 'people-outline'} size={18} color="#0050B3" />
                    <Text className="shrink text-sm font-semibold text-slate-800">{student ? 'Tìm lớp với AI' : 'Gặp tư vấn viên'}</Text>
                </Pressable>
            </View>
        </View>
    );
}

export function PromptExamples({ examples, onChoose }: { examples: string[]; onChoose: (text: string) => void }) {
    return (
        <View className="mb-3">
            <Text className="mb-1 text-xs font-semibold text-slate-500">Chọn mẫu để chỉnh sửa</Text>
            {examples.map(text => (
                <Pressable key={text} accessibilityRole="button" onPress={() => onChoose(text)}
                    className="mt-1 min-h-[44px] flex-row items-center gap-2 rounded-xl bg-blue-50 px-3 py-2 active:bg-blue-100">
                    <Text className="flex-1 text-sm leading-5 text-fpt-blue">{text}</Text>
                    <Ionicons name="arrow-up-outline" size={16} color="#0050B3" />
                </Pressable>
            ))}
        </View>
    );
}
