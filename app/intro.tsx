import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  Image,
  TouchableOpacity,
  ScrollView,
  Alert,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import COLORS from '@/constants/colors';
import { BackButton } from '@/components/service';

export default function Intro() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ fromHome?: string }>();

  const [storeTypes, setStoreTypes] = useState<string[]>([]);
  const [diet, setDiet] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [introImg, setIntroImg] = useState('');

  useEffect(() => {
    loadSavedData();
  }, []);

  const loadSavedData = async () => {
    try {
      const [introImage, storeType, savedName, savedFoodType] = await Promise.all([
        AsyncStorage.getItem('intro_img'),
        AsyncStorage.getItem('store_type'),
        AsyncStorage.getItem('user_name'),
        AsyncStorage.getItem('user_food_type'),
      ]);

      if (introImage) setIntroImg(introImage);
      if (savedName) setName(savedName);

      if (storeType) {
        const parsedTypes = JSON.parse(storeType);
        setStoreTypes(parsedTypes);
        setDiet(
          savedFoodType && parsedTypes.includes(savedFoodType)
            ? savedFoodType
            : parsedTypes[0]
        );
      }
    } catch (e) {
      console.log('Intro load error:', e);
    }
  };

  const handleContinue = async () => {
    if (!name.trim()) {
      Alert.alert('Name required', 'Please enter your name');
      return;
    }

    try {
      await AsyncStorage.setItem('user_name', name.trim());
      await AsyncStorage.setItem('user_food_type', diet || '');
      router.push(params.fromHome ? '/(tabs)' : '/location');
    } catch (e) {
      Alert.alert('Error', 'Failed to save data');
    }
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <StatusBar style="dark" />

      {/* Header */}
      <View style={styles.header}>
        <BackButton />
        <TouchableOpacity onPress={() => router.push('/location')}>
          <Text style={styles.skip}>Skip</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        {/* Image */}
        <View style={styles.imageWrapper}>
          <Image source={{ uri: introImg }} style={styles.heroImage} />
          <View style={styles.overlay} />
        </View>

        {/* Title */}
        <View style={styles.center}>
          <Text style={styles.title}>Let's get to know you!</Text>
          <Text style={styles.subtitle}>We'll curate your menu based on what you love.</Text>
        </View>

        {/* Name */}
        <View style={styles.section}>
          <Text style={styles.label}>What should we call you?</Text>
          <View style={styles.inputWrapper}>
            <MaterialIcons name="person" size={22} color={COLORS.primary} />
            <TextInput
              style={styles.input}
              placeholder="Enter your name"
              placeholderTextColor={COLORS.gray}
              value={name}
              onChangeText={setName}
            />
          </View>
        </View>

        {/* Preferences */}
        <View style={styles.section}>
          <Text style={styles.label2}>Select your food preferences</Text>
          <View style={styles.chips}>
            {storeTypes.map((type, index) => (
              <TouchableOpacity
                key={index}
                style={[styles.chip, diet === type && styles.chipActive]}
                onPress={() => setDiet(type)}
              >
                <Text style={[styles.chipText, diet === type && styles.chipTextActive]}>
                  {type}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </ScrollView>

      {/* Footer */}
      <View style={[styles.footer, { paddingBottom: insets.bottom + 12 }]}>
        <TouchableOpacity style={styles.continueBtn} onPress={handleContinue}>
          <Text style={styles.continueText}>Continue</Text>
          <MaterialIcons name="arrow-forward" size={20} color="#fff" />
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.secondary },

  header: {
    padding: 20,
    paddingTop: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  skip: { fontSize: 14, fontWeight: '600', color: COLORS.gray },

  scroll: { padding: 20, paddingBottom: 120 },

  imageWrapper: { height: 180, borderRadius: 16, overflow: 'hidden', marginBottom: 20 },

  heroImage: { width: '100%', height: '100%' },

  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.3)',
  },

  center: { marginBottom: 25 },

  title: { fontSize: 28, fontWeight: '700', color: COLORS.text },

  subtitle: { fontSize: 15, color: COLORS.gray, marginTop: 8 },

  section: { marginBottom: 25 },

  label: { fontSize: 16, fontWeight: '600', marginBottom: 10 },

  label2: { fontSize: 18, fontWeight: '700', marginBottom: 12 },

  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    height: 55,
    paddingHorizontal: 14,
    borderRadius: 14,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#ddd',
  },

  input: { flex: 1, fontSize: 16, color: COLORS.text },

  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },

  chip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#ddd',
  },

  chipActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },

  chipText: { fontSize: 14, color: COLORS.gray },

  chipTextActive: { color: '#fff', fontWeight: '600' },

  footer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    padding: 20,
    paddingTop: 12,
    backgroundColor: COLORS.secondary,
  },

  continueBtn: {
    height: 48,
    borderRadius: 14,
    backgroundColor: COLORS.primary,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },

  continueText: { color: '#fff', fontSize: 18, fontWeight: '700' },
});
