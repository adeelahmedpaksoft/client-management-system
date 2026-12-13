import React from 'react';
import { View, Text } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { NavigationContainer, DefaultTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';

import { AuthProvider, useAuth } from './src/context/AuthContext';
import { ToastProvider } from './src/context/ToastContext';
import { NotificationProvider } from './src/context/NotificationContext';
import { LoginScreen, RegisterScreen, ForgotScreen } from './src/screens/AuthScreens';
import DashboardScreen from './src/screens/DashboardScreen';
import ClientsScreen from './src/screens/ClientsScreen';
import ClientFormScreen from './src/screens/ClientFormScreen';
import ClientDetailScreen from './src/screens/ClientDetailScreen';
import NotificationsScreen from './src/screens/NotificationsScreen';
import { colors, gradients } from './src/theme';
import { Loader } from './src/components/ui';

const Stack = createNativeStackNavigator();

const theme = { ...DefaultTheme, colors: { ...DefaultTheme.colors, background: colors.bg, primary: colors.purple } };

// Web URLs (e.g. /clients/123)
const linking = {
  prefixes: [],
  config: {
    screens: {
      Login: 'login',
      Register: 'register',
      Forgot: 'forgot-password',
      Dashboard: '',
      Clients: 'clients',
      ClientForm: 'client/form/:id?',
      ClientDetail: 'clients/:id',
      Notifications: 'notifications',
    },
  },
};

function Splash() {
  return (
    <LinearGradient colors={['#F5F0FF', '#FFFFFF', '#FDF2F8']} style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
      <LinearGradient colors={gradients.primary} style={{ width: 90, height: 90, borderRadius: 28, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ fontSize: 44 }}>🗂️</Text>
      </LinearGradient>
      <Text style={{ fontSize: 22, fontWeight: '900', color: colors.text, marginTop: 16 }}>Client Management System</Text>
      <Loader text="" />
    </LinearGradient>
  );
}

function Routes() {
  const { token, loading } = useAuth();
  if (loading) return <Splash />;
  return (
    <NavigationContainer theme={theme} linking={linking} documentTitle={{ formatter: (o, r) => `${r?.name || 'Home'} • Client Management System` }}>
      <Stack.Navigator screenOptions={{ headerShown: false, animation: 'slide_from_right', contentStyle: { backgroundColor: colors.bg } }}>
        {!token ? (
          <>
            <Stack.Screen name="Login" component={LoginScreen} />
            <Stack.Screen name="Register" component={RegisterScreen} />
            <Stack.Screen name="Forgot" component={ForgotScreen} />
          </>
        ) : (
          <>
            <Stack.Screen name="Dashboard" component={DashboardScreen} />
            <Stack.Screen name="Clients" component={ClientsScreen} />
            <Stack.Screen name="ClientForm" component={ClientFormScreen} />
            <Stack.Screen name="ClientDetail" component={ClientDetailScreen} />
            <Stack.Screen name="Notifications" component={NotificationsScreen} />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <View style={{ flex: 1, backgroundColor: colors.bg }}>
        <ToastProvider>
          <AuthProvider>
            <NotificationProvider>
              <StatusBar style="dark" />
              <Routes />
            </NotificationProvider>
          </AuthProvider>
        </ToastProvider>
      </View>
    </SafeAreaProvider>
  );
}
