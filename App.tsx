import React, { useEffect, useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { View, ActivityIndicator, Text, TouchableOpacity, StyleSheet } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import LoginScreen from './src/screens/LoginScreen';
import DashboardScreen from './src/screens/DashboardScreen';
import BookingsScreen from './src/screens/BookingsScreen';
import ServicesScreen from './src/screens/ServicesScreen';
import BookingDetailScreen from './src/screens/BookingDetailScreen';
import ServiceDetailScreen from './src/screens/ServiceDetailScreen';
import NewBookingScreen from './src/screens/NewBookingScreen';
import AddServiceScreen from './src/screens/AddServiceScreen';
import ProfileScreen from './src/screens/ProfileScreen';
import BusinessProfileScreen from './src/screens/BusinessProfileScreen';
import { setAuthToken } from './src/api/api';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();
const AUTH_TOKEN_KEY = '@beauty_bliss_auth_token';

function MainTabs({ onSignOut }: { onSignOut: () => void }) {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: '#ec4899',
        tabBarInactiveTintColor: '#9ca3af',
        tabBarStyle: { paddingBottom: 6, paddingTop: 4, height: 60 },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
        tabBarIcon: ({ color, size, focused }) => {
          const icons: Record<string, { active: React.ComponentProps<typeof Ionicons>['name']; inactive: React.ComponentProps<typeof Ionicons>['name'] }> = {
            Dashboard: { active: 'home', inactive: 'home-outline' },
            Bookings: { active: 'calendar', inactive: 'calendar-outline' },
            Services: { active: 'cut', inactive: 'cut-outline' },
            Profile: { active: 'person-circle', inactive: 'person-circle-outline' },
          };
          const iconSet = icons[route.name];
          return <Ionicons name={focused ? iconSet.active : iconSet.inactive} size={size} color={color} />;
        },
      })}
    >
      <Tab.Screen name="Dashboard" component={DashboardScreen} />
      <Tab.Screen name="Bookings" component={BookingsScreen} />
      <Tab.Screen name="Services" component={ServicesScreen} />
      <Tab.Screen name="Profile">
        {(props) => <ProfileScreen {...props} onSignOut={onSignOut} />}
      </Tab.Screen>
    </Tab.Navigator>
  );
}

export default function App() {
  const [authToken, setAuthTokenState] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    AsyncStorage.getItem(AUTH_TOKEN_KEY)
      .then((token) => {
        if (token) {
          setAuthToken(token);
          setAuthTokenState(token);
        }
      })
      .catch(() => {})
      .finally(() => setIsLoading(false));
  }, []);

  const handleSignIn = async (token: string, _user?: any) => {
    await AsyncStorage.setItem(AUTH_TOKEN_KEY, token);
    setAuthToken(token);
    setAuthTokenState(token);
  };

  const handleSignOut = async () => {
    await AsyncStorage.removeItem(AUTH_TOKEN_KEY);
    setAuthToken(undefined);
    setAuthTokenState(null);
  };

  if (isLoading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#fff' }}>
        <View style={{ alignItems: 'center', marginBottom: 24 }}>
          <Ionicons name="cut" size={48} color="#ec4899" />
          <Text style={{ fontSize: 26, fontWeight: '700', color: '#ec4899', marginTop: 12 }}>
            Drista Beauty Bliss
          </Text>
        </View>
        <ActivityIndicator size="large" color="#ec4899" />
      </View>
    );
  }

  return (
    <NavigationContainer>
      <StatusBar style="auto" />
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {!authToken ? (
          <Stack.Screen name="Login">
            {(props) => <LoginScreen {...props} onSignIn={handleSignIn} />}
          </Stack.Screen>
        ) : (
          <>
            <Stack.Screen name="Main">
              {() => <MainTabs onSignOut={handleSignOut} />}
            </Stack.Screen>
            <Stack.Screen name="BookingDetail" component={BookingDetailScreen} />
            <Stack.Screen name="ServiceDetail" component={ServiceDetailScreen} />
            <Stack.Screen name="NewBooking" component={NewBookingScreen} />
            <Stack.Screen name="AddService" component={AddServiceScreen} />
            <Stack.Screen name="BusinessProfile" component={BusinessProfileScreen} />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}

