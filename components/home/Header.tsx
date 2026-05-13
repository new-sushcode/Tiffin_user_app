import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Dimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import COLORS from '@/constants/colors';

const { width } = Dimensions.get('window');
const PRIMARY = COLORS.primary;

export default function Header() {
  const router = useRouter();
  const [savedAddress, setSavedAddress] = useState('Loading...');

  useEffect(() => {
    getSavedLocation();
  }, []);

  const getSavedLocation = async () => {
    try {
      const stored = await AsyncStorage.getItem('@selected_location');
      if (stored) {
        const data = JSON.parse(stored);
        setSavedAddress(data.address || 'No address found');
      } else {
        setSavedAddress('Select location');
      }
    } catch {
      setSavedAddress('Select location');
    }
  };

  return (
    <View style={styles.header}>
      <View>
        <Text style={styles.delivering}>Delivering to</Text>
        <TouchableOpacity
          style={styles.locationRow}
          activeOpacity={0.7}
          onPress={() => router.push('/location')}
        >
          <Ionicons name="location-sharp" size={20} color={PRIMARY} />
          <Text numberOfLines={1} style={styles.locationText}>{savedAddress}</Text>
          <Ionicons name="chevron-down" size={18} color="#8b8b8b" />
        </TouchableOpacity>
      </View>

      <TouchableOpacity style={styles.iconButton} onPress={() => router.push('/notification' as any)}>
        <Ionicons name="notifications-outline" size={22} color="#333" />
        <View style={styles.badge} />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: 16,
    paddingTop: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  delivering: {
    fontSize: 11,
    color: '#8b8b8b',
    textTransform: 'uppercase',
    fontWeight: '600',
  },
  locationRow: {
    marginTop: 4,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  locationText: {
    maxWidth: width * 0.55,
    fontSize: 12,
    color: COLORS.text,
  },
  iconButton: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  badge: {
    width: 10,
    height: 10,
    borderRadius: 6,
    position: 'absolute',
    right: 6,
    top: 6,
    backgroundColor: '#FF3B30',
    borderWidth: 1,
    borderColor: '#fff',
  },
});
