import { Redirect, Tabs, useRouter } from 'expo-router';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { Colors } from '@/constants/Colors';
import { View, Text, ActivityIndicator, Platform, TouchableOpacity } from 'react-native';

// İkonsuz, sadece metin olan minimal Tab tasarımı
function TabText({ label, focused, color }: {
  label: string;
  focused: boolean;
  color: string;
}) {
  return (
    <View style={{ alignItems: 'center', justifyContent: 'center', height: '100%', paddingTop: 10 }}>
      <Text style={{
        fontSize: 13,
        fontWeight: focused ? '800' : '500',
        color,
        letterSpacing: 0.5,
      }}>
        {label}
      </Text>
    </View>
  );
}

// Ortadaki yuvarlak '+' Butonu (Oluştur)
function CreateButton({ onPress }: any) {
  const { colors } = useTheme();
  return (
    <TouchableOpacity
      style={{
        top: -12,
        justifyContent: 'center',
        alignItems: 'center',
      }}
      onPress={onPress}
      activeOpacity={0.85}
    >
      <View style={{
        width: 56,
        height: 56,
        borderRadius: 28,
        backgroundColor: Colors.primary,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 4,
        borderColor: colors.background,
        shadowColor: Colors.primary,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.25,
        shadowRadius: 6,
        elevation: 5,
      }}>
        <Text style={{ color: '#fff', fontSize: 26, fontWeight: '300', marginTop: -2 }}>+</Text>
      </View>
    </TouchableOpacity>
  );
}

export default function TabLayout() {
  const { session, loading } = useAuth();
  const { colors } = useTheme();
  const router = useRouter();

  if (loading) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color={Colors.primary} size="large" />
      </View>
    );
  }

  if (!session) return <Redirect href="/(auth)" />;

  return (
    <Tabs
      screenOptions={{
        headerShown: false, // Üst Header tamamen kapalı, sayfaların kendi içinde daha sade tasarlanacak
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: Colors.border,
          borderTopWidth: 1,
          height: Platform.OS === 'ios' ? 85 : 65,
          paddingBottom: Platform.OS === 'ios' ? 26 : 10,
          shadowColor: '#000',
          shadowOffset: { width: 0, height: -2 },
          shadowOpacity: 0.04,
          shadowRadius: 8,
          elevation: 10,
        },
        tabBarShowLabel: false, // Label'ları özel Component ile çiziyoruz
        tabBarActiveTintColor: Colors.primary,
        tabBarInactiveTintColor: Colors.textMuted,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Ana Sayfa',
          tabBarIcon: ({ focused, color }) => (
            <TabText label="Ana Sayfa" focused={focused} color={color as string} />
          ),
        }}
      />
      <Tabs.Screen
        name="explore"
        options={{
          title: 'Keşfet',
          tabBarIcon: ({ focused, color }) => (
            <TabText label="Keşfet" focused={focused} color={color as string} />
          ),
        }}
      />
      
      {/* Ortadaki Oluştur (+) Butonu */}
      <Tabs.Screen
        name="create"
        options={{
          title: 'Oluştur',
          tabBarButton: (props) => (
            <CreateButton {...props} onPress={() => router.push('/(tabs)/create')} />
          ),
        }}
      />

      <Tabs.Screen
        name="library"
        options={{
          title: 'Kitaplık',
          tabBarIcon: ({ focused, color }) => (
            <TabText label="Kitaplık" focused={focused} color={color as string} />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profil',
          tabBarIcon: ({ focused, color }) => (
            <TabText label="Profil" focused={focused} color={color as string} />
          ),
        }}
      />
    </Tabs>
  );
}
