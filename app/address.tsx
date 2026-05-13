import React, { useRef, useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, TextInput,
  Animated, FlatList, Keyboard, ScrollView, ActivityIndicator, Alert, Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import MapView, { PROVIDER_GOOGLE } from 'react-native-maps';
import * as ExpoLocation from 'expo-location';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { MaterialIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import { addAddress, removeAddress } from '@/src/api/api';
import COLORS from '@/constants/colors';

const PRIMARY = COLORS.primary;
const GOOGLE_API_KEY = 'AIzaSyBBerV5GBEoARRWA_S4nZt4eNSSm_Q8wOc';

interface SavedAddress {
  id: string;
  user_id?: string;
  address: string;
  house_no?: string;
  landmark?: string;
  type?: string;
  lat?: number;
  lng?: number;
  address_id?: string;
}

export default function AddressScreen() {
  const router = useRouter();
  const mapRef = useRef<MapView>(null);
  const pulse = useRef(new Animated.Value(0)).current;

  const [region, setRegion] = useState({ latitude: 28.6139, longitude: 77.209, latitudeDelta: 0.01, longitudeDelta: 0.01 });
  const [currentAddress, setCurrentAddress] = useState('Getting your location...');
  const [searchText, setSearchText] = useState('');
  const [predictions, setPredictions] = useState<any[]>([]);
  const [showPredictions, setShowPredictions] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isLocationSelected, setIsLocationSelected] = useState(false);
  const [houseNo, setHouseNo] = useState('');
  const [landmark, setLandmark] = useState('');
  const [addressType, setAddressType] = useState('Home');
  const [isSaving, setIsSaving] = useState(false);
  const [savedAddresses, setSavedAddresses] = useState<SavedAddress[]>([]);
  const [showForm, setShowForm] = useState(false);

  useEffect(() => {
    startPulse();
    getCurrentLocation();
    loadSavedAddresses();
  }, []);

  const startPulse = () => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 900, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0, duration: 900, useNativeDriver: true }),
      ])
    ).start();
  };

  const loadSavedAddresses = async () => {
    const stored = await AsyncStorage.getItem('user_addresses');
    if (stored) setSavedAddresses(JSON.parse(stored));
  };

  const getAddressFromCoords = async (lat: number, lng: number) => {
    try {
      const res = await fetch(`https://maps.googleapis.com/maps/api/geocode/json?latlng=${lat},${lng}&key=${GOOGLE_API_KEY}`);
      const data = await res.json();
      if (data.results?.length) return data.results[0].formatted_address;
    } catch {}
    return `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
  };

  const getCurrentLocation = async () => {
    const { status } = await ExpoLocation.requestForegroundPermissionsAsync();
    if (status !== 'granted') return;
    const pos = await ExpoLocation.getCurrentPositionAsync({ accuracy: ExpoLocation.Accuracy.High });
    const { latitude, longitude } = pos.coords;
    const newRegion = { latitude, longitude, latitudeDelta: 0.01, longitudeDelta: 0.01 };
    mapRef.current?.animateToRegion(newRegion, 600);
    setRegion(newRegion);
    const addr = await getAddressFromCoords(latitude, longitude);
    setCurrentAddress(addr);
    setIsLocationSelected(true);
    setShowForm(true);
  };

  const searchPlaces = async (text: string) => {
    if (!text || text.length < 3) { setPredictions([]); setShowPredictions(false); return; }
    setIsLoading(true);
    try {
      const res = await fetch(`https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(text)}&key=${GOOGLE_API_KEY}`);
      const data = await res.json();
      if (data.results?.length) {
        const formatted = data.results.slice(0, 5).map((r: any, i: number) => ({
          place_id: r.place_id || `g_${i}`,
          description: r.formatted_address,
          structured_formatting: { main_text: r.formatted_address.split(',')[0], secondary_text: r.formatted_address.split(',').slice(1).join(',').trim() },
          geometry: { lat: r.geometry.location.lat, lng: r.geometry.location.lng },
        }));
        setPredictions(formatted);
        setShowPredictions(true);
      } else {
        setPredictions([]); setShowPredictions(false);
      }
    } catch {} finally { setIsLoading(false); }
  };

  const handlePredictionSelect = async (prediction: any) => {
    const { lat, lng } = prediction.geometry;
    const newRegion = { latitude: lat, longitude: lng, latitudeDelta: 0.01, longitudeDelta: 0.01 };
    mapRef.current?.animateToRegion(newRegion, 600);
    setRegion(newRegion);
    setCurrentAddress(prediction.description);
    setShowPredictions(false);
    setSearchText('');
    setIsLocationSelected(true);
    setShowForm(true);
    Keyboard.dismiss();
  };

  const onRegionChangeComplete = async (r: any) => {
    setRegion(r);
    const addr = await getAddressFromCoords(r.latitude, r.longitude);
    setCurrentAddress(addr);
    setIsLocationSelected(true);
    setShowForm(true);
  };

  const handleSaveAddress = async () => {
    if (!houseNo.trim()) { Alert.alert('', 'Please enter house number'); return; }
    setIsSaving(true);
    try {
      const userId = await AsyncStorage.getItem('user_id');
      if (!userId) { Alert.alert('', 'Please login to continue.'); return; }
      const res = await addAddress(userId, currentAddress, houseNo.trim(), landmark.trim(), addressType, region.latitude, region.longitude);
      let savedAddr: SavedAddress | null = null;
      if (res.addresses?.length) {
        await AsyncStorage.setItem('user_addresses', JSON.stringify(res.addresses));
        setSavedAddresses(res.addresses);
        savedAddr = res.addresses[0];
      } else if (res.data?.length) {
        await AsyncStorage.setItem('user_addresses', JSON.stringify(res.data));
        setSavedAddresses(res.data);
        savedAddr = res.data[0];
      } else if (res.data?.id) {
        savedAddr = res.data;
      }
      if (savedAddr) await AsyncStorage.setItem('delivery_address', JSON.stringify(savedAddr));
      Alert.alert('Success', 'Address saved!');
      router.back();
    } catch {
      Alert.alert('Error', 'Failed to save address. Please try again.');
    } finally { setIsSaving(false); }
  };

  const handleSelectAddress = async (address: SavedAddress) => {
    await AsyncStorage.setItem('delivery_address', JSON.stringify(address));
    router.back();
  };

  const handleDeleteAddress = (addr: SavedAddress) => {
    Alert.alert('Delete Address', 'Are you sure?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => {
        try {
          const res = await removeAddress(addr.id);
          const updated = res.data?.length ? res.data : savedAddresses.filter(a => a.id !== addr.id);
          setSavedAddresses(updated);
          await AsyncStorage.setItem('user_addresses', JSON.stringify(updated));
        } catch { Alert.alert('Error', 'Failed to delete address'); }
      }},
    ]);
  };

  const scale = pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.6] });
  const opacity = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.4, 0] });

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <StatusBar style="dark" />

      <View style={styles.topBar}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <MaterialIcons name="arrow-back" size={24} color="#333" />
        </TouchableOpacity>
        <Text style={styles.topTitle}>Delivery Address</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Map */}
        <View style={styles.mapContainer}>
          <MapView
            ref={mapRef}
            provider={PROVIDER_GOOGLE}
            style={styles.mapView}
            initialRegion={region}
            onRegionChangeComplete={onRegionChangeComplete}
            showsUserLocation
            showsMyLocationButton={false}
          />
          <View pointerEvents="none" style={styles.pinContainer}>
            <Animated.View style={[styles.pulseRing, { opacity, transform: [{ scale }] }]} />
            <MaterialIcons name="location-pin" size={36} color={PRIMARY} />
          </View>
          <TouchableOpacity style={styles.locateFab} onPress={getCurrentLocation}>
            <MaterialIcons name="my-location" size={24} color={PRIMARY} />
          </TouchableOpacity>
        </View>

        <View style={styles.contentSection}>
          <Text style={styles.heading}>Select Delivery Location</Text>
          <Text style={styles.subheading}>Drag the map or search to pin your address.</Text>

          {/* Saved addresses */}
          {savedAddresses.length > 0 && (
            <View style={styles.savedSection}>
              <View style={styles.savedHeader}>
                <Text style={styles.savedTitle}>Saved Addresses</Text>
                <Text style={styles.tapHint}>Tap to select</Text>
              </View>
              {savedAddresses.map((addr, i) => (
                <TouchableOpacity key={addr.id || i} style={styles.savedCard} onPress={() => handleSelectAddress(addr)}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.addrType}>{addr.type || 'Home'}</Text>
                    <Text style={styles.addrText} numberOfLines={1}>
                      {addr.house_no ? `${addr.house_no}, ` : ''}{addr.address}{addr.landmark ? `, ${addr.landmark}` : ''}
                    </Text>
                  </View>
                  <TouchableOpacity style={styles.deleteBtn} onPress={() => handleDeleteAddress(addr)} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                    <MaterialIcons name="delete" size={20} color="#ff4444" />
                  </TouchableOpacity>
                </TouchableOpacity>
              ))}
            </View>
          )}

          {/* Search */}
          <View style={styles.searchWrap}>
            <View style={styles.searchBox}>
              <MaterialIcons name="search" size={20} color="#666" style={{ marginRight: 8 }} />
              <TextInput
                style={styles.searchInput}
                placeholder="Search for a location..."
                placeholderTextColor="#999"
                value={searchText}
                onChangeText={t => { setSearchText(t); searchPlaces(t); }}
                onFocus={() => setShowPredictions(predictions.length > 0)}
              />
              {isLoading && <ActivityIndicator size="small" color="#666" />}
            </View>
            {showPredictions && predictions.length > 0 && (
              <View style={styles.predictionsBox}>
                <FlatList
                  data={predictions}
                  keyExtractor={item => item.place_id}
                  keyboardShouldPersistTaps="handled"
                  scrollEnabled={false}
                  renderItem={({ item }) => (
                    <TouchableOpacity style={styles.predItem} onPress={() => handlePredictionSelect(item)}>
                      <MaterialIcons name="location-on" size={18} color="#666" />
                      <View style={{ marginLeft: 10, flex: 1 }}>
                        <Text style={styles.predMain}>{item.structured_formatting?.main_text || item.description}</Text>
                        {item.structured_formatting?.secondary_text ? <Text style={styles.predSub}>{item.structured_formatting.secondary_text}</Text> : null}
                      </View>
                    </TouchableOpacity>
                  )}
                />
              </View>
            )}
          </View>

          {/* Form */}
          {showForm && (
            <View style={styles.form}>
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Selected Address</Text>
                <TextInput style={[styles.input, { minHeight: 70, textAlignVertical: 'top' }]} value={currentAddress} onChangeText={setCurrentAddress} multiline />
              </View>
              <View style={styles.inputGroup}>
                <Text style={styles.label}>House No / Building Name *</Text>
                <TextInput style={styles.input} value={houseNo} onChangeText={setHouseNo} placeholder="e.g. 123, ABC Apartments" />
              </View>
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Landmark</Text>
                <TextInput style={styles.input} value={landmark} onChangeText={setLandmark} placeholder="e.g. Near Metro Station" />
              </View>
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Address Type</Text>
                <View style={styles.typeRow}>
                  {['Home', 'Work', 'Other'].map(t => (
                    <TouchableOpacity key={t} style={[styles.typeBtn, addressType === t && styles.typeBtnActive]} onPress={() => setAddressType(t)}>
                      <Text style={[styles.typeBtnText, addressType === t && styles.typeBtnTextActive]}>{t}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
              <TouchableOpacity
                style={[styles.saveBtn, (!isLocationSelected || isSaving) && styles.saveBtnDisabled]}
                onPress={handleSaveAddress}
                disabled={!isLocationSelected || isSaving}
              >
                {isSaving
                  ? <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><ActivityIndicator size="small" color="#fff" /><Text style={styles.saveBtnText}>Saving...</Text></View>
                  : <Text style={styles.saveBtnText}>Save Address</Text>}
              </TouchableOpacity>
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.secondary },
  topBar: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, backgroundColor: COLORS.secondary },
  backBtn: { width: 40, height: 40, justifyContent: 'center', alignItems: 'center' },
  topTitle: { flex: 1, textAlign: 'center', fontSize: 16, fontWeight: '700', color: '#130e1b' },
  mapContainer: { height: 250, position: 'relative', backgroundColor: '#e5e3df' },
  mapView: { flex: 1 },
  pinContainer: { position: 'absolute', top: '50%', left: '50%', marginLeft: -18, marginTop: -18, alignItems: 'center', justifyContent: 'center' },
  pulseRing: { position: 'absolute', width: 36, height: 36, borderRadius: 18, backgroundColor: PRIMARY },
  locateFab: { position: 'absolute', right: 16, bottom: 16, width: 50, height: 50, borderRadius: 25, backgroundColor: '#fff', justifyContent: 'center', alignItems: 'center', elevation: 6 },
  contentSection: { padding: 20 },
  heading: { fontSize: 22, fontWeight: '800', marginBottom: 4, color: '#130e1b' },
  subheading: { fontSize: 14, color: '#6b6b7f', marginBottom: 16 },
  savedSection: { marginBottom: 20 },
  savedHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  savedTitle: { fontSize: 16, fontWeight: '700', color: '#130e1b' },
  tapHint: { fontSize: 12, color: '#6b6b7f' },
  savedCard: { flexDirection: 'row', backgroundColor: '#fff', borderRadius: 12, padding: 14, marginBottom: 10, alignItems: 'center', borderWidth: 1, borderColor: '#e6e6e6' },
  addrType: { fontSize: 14, fontWeight: '600', color: PRIMARY, marginBottom: 4 },
  addrText: { fontSize: 13, color: '#666' },
  deleteBtn: { padding: 8 },
  searchWrap: { marginBottom: 10, zIndex: 100 },
  searchBox: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderRadius: 14, borderWidth: 1, borderColor: '#e6e6e6', paddingHorizontal: 12, height: 44 },
  searchInput: { flex: 1, fontSize: 15, color: '#130e1b', padding: 0 },
  predictionsBox: { backgroundColor: '#fff', borderRadius: 12, borderWidth: 1, borderColor: '#e6e6e6', marginTop: 4, elevation: 3 },
  predItem: { flexDirection: 'row', alignItems: 'center', padding: 12, borderBottomWidth: 0.5, borderBottomColor: '#f0f0f0' },
  predMain: { fontSize: 15, color: '#130e1b', fontWeight: '500' },
  predSub: { fontSize: 13, color: '#666', marginTop: 2 },
  form: { marginTop: 8 },
  inputGroup: { marginBottom: 16 },
  label: { fontSize: 14, fontWeight: '600', color: '#130e1b', marginBottom: 8 },
  input: { borderWidth: 1, borderColor: '#e6e6e6', borderRadius: 8, paddingHorizontal: 12, paddingVertical: 10, fontSize: 15, color: '#130e1b', backgroundColor: '#fff' },
  typeRow: { flexDirection: 'row', gap: 8 },
  typeBtn: { flex: 1, paddingVertical: 10, borderWidth: 1, borderColor: '#e6e6e6', borderRadius: 8, alignItems: 'center', backgroundColor: '#fff' },
  typeBtnActive: { backgroundColor: PRIMARY, borderColor: PRIMARY },
  typeBtnText: { fontSize: 14, fontWeight: '500', color: '#666' },
  typeBtnTextActive: { color: '#fff' },
  saveBtn: { backgroundColor: PRIMARY, borderRadius: 12, paddingVertical: 14, alignItems: 'center', marginTop: 8 },
  saveBtnDisabled: { backgroundColor: '#ccc' },
  saveBtnText: { color: '#fff', fontSize: 16, fontWeight: '700' },
});
