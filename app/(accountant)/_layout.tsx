import { Stack } from 'expo-router';

export default function AccountantLayout() {
    return <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="refunds" />
        <Stack.Screen name="receiving-account" />
    </Stack>;
}
