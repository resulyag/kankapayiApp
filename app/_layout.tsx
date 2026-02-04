import { Stack } from 'expo-router';
import { Colors } from '../constants/theme';

export default function RootLayout() {
    return (
        <Stack
            screenOptions={{
                headerShown: false,
                headerStyle: {
                    backgroundColor: Colors.white,
                },
                headerTitleStyle: {
                    fontWeight: 'bold',
                    color: Colors.black,
                },
                headerTintColor: Colors.primary,
            }}
        >
            <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        </Stack>
    );
}
