import { Stack } from 'expo-router';

export default function CommonLayout() {
    return (
        <Stack screenOptions={{ headerShown: false }}>
            <Stack.Screen name="chat" />
            <Stack.Screen name="chat-room/[id]" />
            <Stack.Screen name="change-password" />
            <Stack.Screen name="notifications" />
            <Stack.Screen name="consultations" />
            <Stack.Screen name="new-chat" />
            <Stack.Screen name="waitlist" />
            <Stack.Screen name="course-advice" />
            <Stack.Screen name="class-transfers" />
            <Stack.Screen name="policy-help" />
            <Stack.Screen name="class-quizzes/[id]" />
        </Stack>
    );
}
