import { useEffect, useState } from 'react';
import { Redirect } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Loader } from '@/components/service';

export default function Index() {
  const [ready, setReady] = useState(false);
  const [hasLocation, setHasLocation] = useState(false);

  useEffect(() => {
    checkOnboarding();
  }, []);

  const checkOnboarding = async () => {
    try {
      const stored = await AsyncStorage.getItem('@selected_location');
      if (stored) {
        const data = JSON.parse(stored);
        if (data?.latitude && data?.longitude) {
          setHasLocation(true);
        }
      }
    } catch (_) {}
    setReady(true);
  };

  if (!ready) return <Loader text="Loading..." />;

  return <Redirect href={hasLocation ? '/(tabs)' : '/welcome'} />;
}
