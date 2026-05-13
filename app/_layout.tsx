import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { LogLevel, OneSignal, type NotificationClickEvent, type PushSubscriptionChangedState } from "react-native-onesignal";
import 'react-native-reanimated';

import { useColorScheme } from '@/hooks/use-color-scheme';
import { useEffect } from 'react';

export default function RootLayout() {
  const colorScheme = useColorScheme();

  useEffect(() => {
    OneSignal.Debug.setLogLevel(LogLevel.Verbose);
    OneSignal.initialize("12e1a753-70cb-4fe6-8bac-040ca86d80a5");
    OneSignal.Notifications.requestPermission(true);

    const onSubscriptionChange = (event: PushSubscriptionChangedState) => {
      console.log("OneSignal subscription id:", event.current.id);
      console.log("OneSignal token:", event.current.token);
      console.log("OneSignal opted in:", event.current.optedIn);
    };

    const onNotificationClick = (event: NotificationClickEvent) => {
      console.log("OneSignal: notification clicked:", event);
    };

    OneSignal.User.pushSubscription.addEventListener("change", onSubscriptionChange);
    OneSignal.Notifications.addEventListener("click", onNotificationClick);

    return () => {
      OneSignal.Notifications.removeEventListener("click", onNotificationClick);
      OneSignal.User.pushSubscription.removeEventListener("change", onSubscriptionChange);
    };
  }, []);

  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="welcome" />
        <Stack.Screen name="intro" />
        <Stack.Screen name="location" />
        <Stack.Screen name="search" />
        <Stack.Screen name="store/[storeId]" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="login" />
        <Stack.Screen name="signup" />
        <Stack.Screen name="otp" />
        <Stack.Screen name="forgot" />
        <Stack.Screen name="done" />
        <Stack.Screen name="cart" />
        <Stack.Screen name="checkout" />
        <Stack.Screen name="thanks" />
        <Stack.Screen name="address" />
        <Stack.Screen name="account" />
        <Stack.Screen name="wallet" />
        <Stack.Screen name="setting" />
        <Stack.Screen name="subscription" />
        <Stack.Screen name="refer" />
        <Stack.Screen name="contact" />
        <Stack.Screen name="language" />
        <Stack.Screen name="delivery" />
        <Stack.Screen name="notification" />
        <Stack.Screen name="category" />
        <Stack.Screen name="storeinfo" />
        <Stack.Screen name="modal" options={{ presentation: 'modal', headerShown: true, title: 'Modal' }} />
      </Stack>
      <StatusBar style="auto" />
    </ThemeProvider>
  );
}
