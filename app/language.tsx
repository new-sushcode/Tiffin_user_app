import React, { useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  FlatList, TextInput, Alert, Pressable,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import COLORS from '@/constants/colors';

const LANGUAGES = [
  { id: 'en', title: 'English (US)', subtitle: 'Default', flag: '🇺🇸' },
  { id: 'es', title: 'Spanish', subtitle: 'Español', flag: '🇪🇸' },
  { id: 'hi', title: 'Hindi', subtitle: 'हिंदी', flag: '🇮🇳' },
  { id: 'fr', title: 'French', subtitle: 'Français', flag: '🇫🇷' },
  { id: 'de', title: 'German', subtitle: 'Deutsch', flag: '🇩🇪' },
  { id: 'pt', title: 'Portuguese', subtitle: 'Português', flag: '🇵🇹' },
  { id: 'ar', title: 'Arabic', subtitle: 'العربية', flag: '🇸🇦' },
];

export default function LanguageScreen() {
  const router = useRouter();
  const [selected, setSelected] = useState('en');
  const [search, setSearch] = useState('');

  const filtered = LANGUAGES.filter(l => l.title.toLowerCase().includes(search.toLowerCase()));

  const handleSave = () => {
    const lang = LANGUAGES.find(l => l.id === selected);
    Alert.alert('Language Updated', `Language set to ${lang?.title}`);
    router.back();
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <StatusBar style="dark" backgroundColor="#fff" />

      <View style={styles.header}>
        <Pressable style={styles.backBtn} onPress={() => router.back()}>
          <MaterialIcons name="arrow-back" size={24} color="#333" />
        </Pressable>
        <Text style={styles.headerTitle}>Select Language</Text>
        <View style={{ width: 48 }} />
      </View>

      <View style={styles.body}>
        <View style={styles.topContent}>
          <Text style={styles.title}>Choose your preferred language</Text>
          <Text style={styles.description}>Select the language you want to use for the app interface.</Text>

          <View style={styles.searchBox}>
            <MaterialIcons name="search" size={20} color="#9CA3AF" />
            <TextInput
              placeholder="Search language"
              placeholderTextColor="#9CA3AF"
              style={styles.searchInput}
              value={search}
              onChangeText={setSearch}
            />
          </View>
        </View>

        <FlatList
          data={filtered}
          keyExtractor={item => item.id}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => {
            const isSelected = item.id === selected;
            return (
              <TouchableOpacity
                activeOpacity={0.8}
                style={[styles.langCard, isSelected && styles.selectedCard]}
                onPress={() => setSelected(item.id)}
              >
                <View style={styles.flagCircle}>
                  <Text style={styles.flag}>{item.flag}</Text>
                </View>
                <View style={styles.langInfo}>
                  <Text style={styles.langTitle}>{item.title}</Text>
                  <Text style={styles.langSubtitle}>{item.subtitle}</Text>
                </View>
                <View style={[styles.radio, isSelected && styles.radioSelected]}>
                  {isSelected && <MaterialIcons name="check" size={14} color="#fff" />}
                </View>
              </TouchableOpacity>
            );
          }}
        />
      </View>

      <View style={styles.footer}>
        <TouchableOpacity style={styles.saveBtn} onPress={handleSave}>
          <Text style={styles.saveBtnText}>Save Changes</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#fff' },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 4, paddingVertical: 4, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#f0f0f0' },
  backBtn: { width: 48, height: 48, justifyContent: 'center', alignItems: 'center' },
  headerTitle: { flex: 1, textAlign: 'center', fontSize: 18, fontWeight: '700', color: '#130e1b' },
  body: { flex: 1, backgroundColor: COLORS.secondary },

  topContent: { paddingHorizontal: 16, paddingTop: 16, backgroundColor: COLORS.secondary },
  title: { fontSize: 24, fontWeight: '800', color: '#111417', marginBottom: 4 },
  description: { fontSize: 14, color: '#6B7280', marginBottom: 16 },
  searchBox: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderRadius: 12, paddingHorizontal: 12, height: 48, marginBottom: 12, elevation: 2 },
  searchInput: { flex: 1, marginLeft: 8, fontSize: 16, color: '#111417' },

  list: { paddingHorizontal: 16, paddingBottom: 100 },
  langCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', padding: 12, borderRadius: 16, marginBottom: 12, borderWidth: 2, borderColor: 'transparent' },
  selectedCard: { borderColor: COLORS.primary },
  flagCircle: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#F3F4F6', justifyContent: 'center', alignItems: 'center' },
  flag: { fontSize: 20 },
  langInfo: { flex: 1, marginLeft: 12 },
  langTitle: { fontSize: 16, fontWeight: '700', color: '#111417' },
  langSubtitle: { fontSize: 14, color: '#6B7280', marginTop: 2 },
  radio: { width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: '#D1D5DB', justifyContent: 'center', alignItems: 'center' },
  radioSelected: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },

  footer: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: 16, backgroundColor: COLORS.secondary, borderTopWidth: 1, borderTopColor: '#E5E7EB' },
  saveBtn: { height: 56, borderRadius: 14, backgroundColor: COLORS.primary, justifyContent: 'center', alignItems: 'center' },
  saveBtnText: { color: '#fff', fontSize: 16, fontWeight: '700' },
});
