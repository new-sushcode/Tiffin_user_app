import React, { useRef, useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Animated,
  FlatList,
  Keyboard,
  Platform,
  Alert,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import MapView, { PROVIDER_GOOGLE } from 'react-native-maps';
import * as Location from 'expo-location';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import COLORS from '@/constants/colors';
import { BackButton } from '@/components/service';
import useDebounce from '@/hooks/useDebounce';
import { searchPlacesByText, getAddressFromCoords } from '@/services/googleLocation';

export default function LocationScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const mapRef = useRef<MapView>(null);
  const pulse = useRef(new Animated.Value(0)).current;

  const [region, setRegion] = useState({
    latitude: 28.6139,
    longitude: 77.209,
    latitudeDelta: 0.01,
    longitudeDelta: 0.01,
  });

  const [currentAddress, setCurrentAddress] = useState('Getting your location...');
  const [searchText, setSearchText] = useState('');
  const [predictions, setPredictions] = useState<any[]>([]);
  const [showPredictions, setShowPredictions] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isLocationSelected, setIsLocationSelected] = useState(false);

  const debouncedSearch = useDebounce(searchText, 600);

  const headerHeight = insets.top + 52;

  useEffect(() => {
    startPulse();
    getCurrentLocation();
  }, []);

  useEffect(() => {
    if (!debouncedSearch) {
      setPredictions([]);
      setShowPredictions(false);
      return;
    }
    fetchSearchResults(debouncedSearch);
  }, [debouncedSearch]);

  const startPulse = () => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 900, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0, duration: 900, useNativeDriver: true }),
      ])
    ).start();
  };

  const getCurrentLocation = async () => {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission denied', 'Location permission is needed to show nearby stores.');
      setCurrentAddress('Location permission denied');
      return;
    }

    try {
      const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
      const newRegion = {
        latitude: pos.coords.latitude,
        longitude: pos.coords.longitude,
        latitudeDelta: 0.01,
        longitudeDelta: 0.01,
      };
      mapRef.current?.animateToRegion(newRegion, 600);
      setRegion(newRegion);
      setCurrentAddress(await getAddressFromCoords(pos.coords.latitude, pos.coords.longitude));
      setIsLocationSelected(true);
    } catch (e) {
      setCurrentAddress('Unable to get location');
    }
  };

  const onRegionChangeComplete = async (newRegion: typeof region) => {
    setRegion(newRegion);
    setCurrentAddress(await getAddressFromCoords(newRegion.latitude, newRegion.longitude));
    setIsLocationSelected(true);
  };

  const fetchSearchResults = async (text: string) => {
    setIsLoading(true);
    const results = await searchPlacesByText(text);
    setPredictions(results);
    setShowPredictions(results.length > 0);
    setIsLoading(false);
  };

  const selectPrediction = (item: any) => {
    const newRegion = {
      latitude: item.lat,
      longitude: item.lng,
      latitudeDelta: 0.01,
      longitudeDelta: 0.01,
    };
    mapRef.current?.animateToRegion(newRegion, 600);
    setRegion(newRegion);
    setCurrentAddress(item.title);
    setSearchText('');
    setShowPredictions(false);
    setIsLocationSelected(true);
    Keyboard.dismiss();
  };

  const handleContinue = async () => {
    await AsyncStorage.setItem(
      '@selected_location',
      JSON.stringify({ latitude: region.latitude, longitude: region.longitude, address: currentAddress })
    );
    router.replace('/(tabs)');
  };

  const scale = pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.6] });
  const opacity = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.4, 0] });

  return (
    <View style={styles.container}>
      <StatusBar style="dark" />

      {/* Header */}
      <View style={[styles.topBar, { height: headerHeight, paddingTop: insets.top + 8 }]}>
        <BackButton />
        <Text style={styles.topTitle}>Select Delivery Area</Text>
        <View style={{ width: 40 }} />
      </View>

      {/* Map */}
      <View style={[styles.mapContainer, { marginTop: headerHeight }]}>
        <MapView
          ref={mapRef}
          provider={PROVIDER_GOOGLE}
          style={styles.map}
          initialRegion={region}
          onRegionChangeComplete={onRegionChangeComplete}
          showsUserLocation
        />

        {/* Center Pin */}
        <View pointerEvents="none" style={styles.pinContainer}>
          <Animated.View style={[styles.pulseRing, { opacity, transform: [{ scale }] }]} />
          <MaterialIcons name="location-pin" size={36} color={COLORS.primary} />
        </View>

        {/* Locate FAB */}
        <TouchableOpacity style={styles.locateFab} onPress={getCurrentLocation}>
          <MaterialIcons name="my-location" size={24} color={COLORS.primary} />
        </TouchableOpacity>
      </View>

      {/* Bottom Sheet */}
      <View style={[styles.bottomSheet, { paddingBottom: insets.bottom + 8 }]}>
        <View style={styles.handle} />

        <Text style={styles.heading}>Select Your Delivery Area</Text>
        <Text style={styles.subheading}>Search or pick your location to show nearby stores.</Text>

        {/* Search */}
        <View style={styles.searchContainer}>
          <View style={styles.searchInputBox}>
            <MaterialIcons name="search" size={20} color={COLORS.gray} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search for location..."
              value={searchText}
              onChangeText={setSearchText}
              placeholderTextColor={COLORS.gray}
            />
            {isLoading && <MaterialIcons name="refresh" size={18} color={COLORS.gray} />}
          </View>

          {showPredictions && (
            <View style={styles.predictionsBox}>
              <FlatList
                data={predictions}
                keyExtractor={(item) => item.id}
                keyboardShouldPersistTaps="handled"
                renderItem={({ item }) => (
                  <TouchableOpacity style={styles.predictionItem} onPress={() => selectPrediction(item)}>
                    <MaterialIcons name="location-on" size={18} color={COLORS.gray} />
                    <Text style={styles.predictionText}>{item.title}</Text>
                  </TouchableOpacity>
                )}
              />
            </View>
          )}
        </View>

        {/* Selected Address */}
        <View style={styles.currentArea}>
          <MaterialIcons name="location-on" size={24} color={COLORS.primary} />
          <Text style={styles.currentText} numberOfLines={2}>{currentAddress}</Text>
        </View>

        {/* Continue */}
        <TouchableOpacity
          style={[styles.continueBtn, !isLocationSelected && styles.disabledBtn]}
          disabled={!isLocationSelected}
          onPress={handleContinue}
        >
          <Text style={styles.continueText}>Continue</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.secondary },

  topBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 16,
    backgroundColor: COLORS.secondary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    zIndex: 10,
  },

  topTitle: { fontSize: 16, fontWeight: '700', color: COLORS.text },

  mapContainer: { flex: 1 },
  map: { flex: 1 },

  pinContainer: {
    position: 'absolute',
    top: '47%',
    left: '50%',
    marginLeft: -18,
  },

  pulseRing: {
    position: 'absolute',
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.primary,
  },

  locateFab: {
    position: 'absolute',
    right: 16,
    bottom: '50%',
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
  },

  bottomSheet: {
    padding: 20,
    backgroundColor: '#fff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
  },

  handle: {
    width: 50,
    height: 6,
    backgroundColor: '#e6e6e6',
    borderRadius: 4,
    alignSelf: 'center',
    marginBottom: 12,
  },

  heading: { fontSize: 22, fontWeight: '800', color: COLORS.text },
  subheading: { fontSize: 14, color: COLORS.gray, marginBottom: 14 },

  searchContainer: { marginBottom: 10 },

  searchInputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e6e6e6',
    borderRadius: 14,
    paddingHorizontal: 12,
    height: 44,
  },

  searchInput: { flex: 1, marginLeft: 8, fontSize: 15, color: COLORS.text },

  predictionsBox: {
    borderWidth: 1,
    borderColor: '#e6e6e6',
    borderRadius: 12,
    marginTop: 4,
    maxHeight: 180,
  },

  predictionItem: { flexDirection: 'row', alignItems: 'center', padding: 12 },

  predictionText: { marginLeft: 8, fontSize: 14, color: COLORS.text },

  currentArea: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    backgroundColor: 'rgba(74,21,148,0.08)',
    borderRadius: 12,
    marginVertical: 10,
  },

  currentText: { marginLeft: 10, fontSize: 14, fontWeight: '600', color: COLORS.text, flex: 1 },

  continueBtn: {
    height: 48,
    backgroundColor: COLORS.primary,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },

  disabledBtn: { backgroundColor: '#ccc' },

  continueText: { color: '#fff', fontSize: 16, fontWeight: '800' },
});
