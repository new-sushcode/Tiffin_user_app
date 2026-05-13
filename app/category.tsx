import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView,
  Pressable, ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { category as fetchCategory } from '@/src/api/api';
import RecommendedList from '@/components/home/RecommendedList';
import COLORS from '@/constants/colors';

function applyFilter(stores: any[], type: string): any[] {
  if (type === 'trending') return stores.filter(s => s.is_trend === 1);
  if (type === 'new-arrival') return [...stores].sort((a, b) => String(a.id).localeCompare(String(b.id)));
  if (type === 'by-rating') return [...stores].sort((a, b) => b.rating - a.rating);
  if (type === 'cheapest') return [...stores].sort((a, b) => (parseInt(a.avg_cost) || 0) - (parseInt(b.avg_cost) || 0));
  return stores;
}

export default function CategoryScreen() {
  const router = useRouter();
  const { id, name } = useLocalSearchParams<{ id: string; name: string }>();

  const [allStores, setAllStores] = useState<any[]>([]);
  const [filteredStores, setFilteredStores] = useState<any[]>([]);
  const [activeFilter, setActiveFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const loadStores = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      const locationStr = await AsyncStorage.getItem('@selected_location');
      let lat = 28.6139;
      let lng = 77.209;
      if (locationStr) {
        const loc = JSON.parse(locationStr);
        lat = loc.latitude ?? lat;
        lng = loc.longitude ?? lng;
      }
      const res = await fetchCategory(id as string, lat, lng);
      const data: any[] = res?.data ?? [];
      setAllStores(data);
      setFilteredStores(applyFilter(data, activeFilter));
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => { loadStores(); }, [loadStores]);

  const handleFilterChange = (type: string) => {
    setActiveFilter(type);
    setFilteredStores(applyFilter(allStores, type));
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <StatusBar style="dark" backgroundColor="#fff" />

      <View style={styles.header}>
        <Pressable style={styles.backBtn} onPress={() => router.canGoBack() ? router.back() : router.replace('/(tabs)' as any)}>
          <MaterialIcons name="arrow-back" size={24} color="#333" />
        </Pressable>
        <Text style={styles.headerTitle} numberOfLines={1}>{name ?? 'Category'}</Text>
        <View style={{ width: 48 }} />
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      ) : error ? (
        <View style={styles.center}>
          <MaterialIcons name="wifi-off" size={48} color="#ddd" />
          <Text style={styles.errorText}>Failed to load stores</Text>
          <Pressable style={styles.retryBtn} onPress={loadStores}>
            <Text style={styles.retryText}>Retry</Text>
          </Pressable>
        </View>
      ) : (
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {allStores.length === 0 ? (
            <View style={styles.empty}>
              <MaterialIcons name="store" size={56} color="#ddd" />
              <Text style={styles.emptyText}>No stores found in this category</Text>
            </View>
          ) : (
            <RecommendedList
              stores={filteredStores}
              activeFilter={activeFilter}
              onFilterChange={handleFilterChange}
              hideHeader={true}
            />
          )}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#fff' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 4,
    paddingVertical: 4,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  backBtn: { width: 48, height: 48, justifyContent: 'center', alignItems: 'center' },
  headerTitle: { flex: 1, textAlign: 'center', fontSize: 18, fontWeight: '700', color: '#130e1b' },

  scroll: { flex: 1, backgroundColor: COLORS.secondary },
  scrollContent: { paddingBottom: 120 },

  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: COLORS.secondary, gap: 12 },
  errorText: { fontSize: 15, color: '#aaa', fontWeight: '500' },
  retryBtn: { marginTop: 4, paddingHorizontal: 24, paddingVertical: 10, backgroundColor: COLORS.primary, borderRadius: 20 },
  retryText: { color: '#fff', fontWeight: '700', fontSize: 14 },

  empty: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingTop: 80, gap: 12 },
  emptyText: { fontSize: 15, color: '#aaa', fontWeight: '500', textAlign: 'center', paddingHorizontal: 32 },
});
