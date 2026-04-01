
import { Stack } from 'expo-router';
import { View, Text } from 'react-native';
import { useTheme } from 'react-native-paper';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import Toast from 'react-native-toast-message';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useEffect } from 'react';
import { AuthProvider } from '../context/AuthContext';
import { RequestCartProvider } from '../context/RequestCartContext';
import { CatalogProvider } from '../context/CatalogContext';
import { ThemeProvider } from '../context/ThemeContext';
import { useAuth } from '../hooks/useAuth';
import { useProtectedRoute } from '../hooks/useProtectedRoute';
import { LoadingScreen } from '../components/LoadingScreen';
import { toastConfig } from '../components/Toast';

function RootLayoutNav() {
  const { isLoading, isAuthenticated, user } = useAuth();
  const theme = useTheme();
  
  useEffect(() => {
    console.log('RootLayoutNav: Loading:', isLoading, 'Auth:', isAuthenticated, 'User Role:', user?.role_id);
  }, [isLoading, isAuthenticated, user]);

  useProtectedRoute();
  
  if (isLoading) {
    return <LoadingScreen />;
  }

  try {
    return (
        <>
          <Stack
            screenOptions={{
              headerStyle: {
                backgroundColor: theme.colors.primary,
              },
              headerTintColor: theme.colors.onPrimary,
              headerTitleStyle: {
                fontWeight: 'bold',
              },
              headerShown: false,
            }}
          >
            <Stack.Screen name="(auth)" options={{ headerShown: false }} />
            <Stack.Screen name="(dashboard)" options={{ headerShown: false }} />
            <Stack.Screen name="(visitor)" options={{ headerShown: false }} />
          </Stack>
          <Toast config={toastConfig} />
        </>
      );
  } catch (error) {
      console.error('CRITICAL RENDER ERROR:', error);
      return (
          <View style={{ padding: 20, flex: 1, justifyContent: 'center' }}>
              <Text style={{ fontSize: 24, fontWeight: 'bold', color: 'red', marginBottom: 10 }}>
                  Error Crítico de Renderizado
              </Text>
              <Text style={{ color: '#666' }}>{String(error)}</Text>
          </View>
      );
  }
}

export default function Layout() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <AuthProvider>
          <CatalogProvider>
            <RequestCartProvider>
              <RootLayoutNav />
            </RequestCartProvider>
          </CatalogProvider>
        </AuthProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
