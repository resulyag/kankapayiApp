import { Tabs } from 'expo-router';
import { Home, Map as MapIcon, UserCircle } from 'lucide-react-native';
import { Colors } from '../../constants/theme';

export default function TabLayout() {
    return (
        <Tabs
            screenOptions={{
                headerShown: false,
                tabBarActiveTintColor: Colors.primary,
                tabBarInactiveTintColor: Colors.gray[400],
                tabBarStyle: {
                    borderTopWidth: 1,
                    borderTopColor: Colors.gray[100],
                    height: 72,
                    paddingBottom: 12,
                    paddingTop: 10,
                },
                headerStyle: {
                    backgroundColor: Colors.white,
                },
                headerTitleStyle: {
                    fontWeight: 'bold',
                    color: Colors.black,
                },
            }}
        >
            <Tabs.Screen
                name="index"
                options={{
                    title: 'İlanlar',
                    tabBarIcon: ({ color }) => <Home size={24} color={color} />,
                    headerTitle: 'KankaPayi',
                }}
            />
            <Tabs.Screen
                name="map"
                options={{
                    title: 'Harita',
                    tabBarIcon: ({ color }) => <MapIcon size={24} color={color} />,
                    headerTitle: 'İlan Haritası',
                }}
            />
            <Tabs.Screen
                name="my-listings"
                options={{
                    title: 'İlanım',
                    tabBarIcon: ({ color }) => <UserCircle size={24} color={color} />,
                    headerTitle: 'Benim İlanlarım',
                }}
            />
        </Tabs>
    );
}
