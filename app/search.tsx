import React, { useRef, useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  TextInput,
  ScrollView,
  TouchableOpacity,
  Image,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import { search } from '@/src/api/api';
import COLORS from '@/constants/colors';

const PRIMARY = COLORS.primary;

export default function Search() {
  const router = useRouter();
  const inputRef = useRef<TextInput>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [trendingStores, setTrendingStores] = useState<any[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem('@trending_stores').then(v => {
      if (v) setTrendingStores(JSON.parse(v));
    });
    const timer = setTimeout(() => inputRef.current?.focus(), 100);
    return () => {
      clearTimeout(timer);
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, []);

  const performSearch = useCallback(async (query: string) => {
    if (!query.trim()) { setSearchResults([]); setHasSearched(false); return; }
    try {
      setIsSearching(true);
      const stored = await AsyncStorage.getItem('@selected_location');
      let lat = 28.6139, lng = 77.209;
      if (stored) { const loc = JSON.parse(stored); lat = loc.latitude; lng = loc.longitude; }
      const res = await search(query, lat, lng);
      setSearchResults(res.data?.stores || []);
      setHasSearched(true);
    } catch {
      setSearchResults([]);
      setHasSearched(true);
    } finally {
      setIsSearching(false);
    }
  }, []);

  const handleSearchChange = useCallback((text: string) => {
    setSearchTerm(text);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => performSearch(text), 300);
  }, [performSearch]);

  const goToStore = (storeId: string) => router.push(`/store/${storeId}` as any);

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <StatusBar style="dark" />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()} activeOpacity={0.7}>
          <MaterialIcons name="arrow-back" size={24} color="#333" />
        </TouchableOpacity>
        <View style={styles.searchWrapper}>
          <MaterialIcons name="search" size={22} color={PRIMARY} style={styles.searchIcon} />
          <TextInput
            ref={inputRef}
            placeholder="Search for meals, plans or vendor"
            style={styles.input}
            autoFocus
            value={searchTerm}
            onChangeText={handleSearchChange}
            returnKeyType="search"
            onSubmitEditing={() => performSearch(searchTerm)}
          />
          {searchTerm.length > 0 && (
            <TouchableOpacity onPress={() => { setSearchTerm(''); setSearchResults([]); setHasSearched(false); }}>
              <MaterialIcons name="close" size={20} color="#999" />
            </TouchableOpacity>
          )}
        </View>
      </View>

      <ScrollView keyboardShouldPersistTaps="handled">
        {isSearching && (
          <View style={styles.loadingRow}>
            <ActivityIndicator size="small" color={PRIMARY} />
            <Text style={styles.loadingText}>Searching...</Text>
          </View>
        )}

        {/* Search results */}
        {hasSearched && searchTerm ? (
          <>
            <Text style={styles.sectionTitle}>
              Search Results {searchResults.length > 0 && `(${searchResults.length})`}
            </Text>

            {searchResults.length > 0 ? (
              <View style={styles.resultsList}>
                {searchResults.map((store, i) => {
                  const cats = store.categories?.map((c: any) => c.name).join(' • ') || '';
                  return (
                    <TouchableOpacity key={store.id || i} style={styles.resultCard} activeOpacity={0.8} onPress={() => goToStore(store.id)}>
                      <View style={styles.resultImgBox}>
                        {store.img ? <Image source={{ uri: store.img }} style={styles.resultImg} /> : <View style={styles.imgPlaceholder}><MaterialIcons name="restaurant" size={24} color="#8b8b8b" /></View>}
                      </View>
                      <View style={styles.resultBody}>
                        <View style={styles.resultHeader}>
                          <Text style={styles.resultTitle} numberOfLines={1}>{store.name}</Text>
                          {store.is_trend === 1 && <View style={styles.tag}><Text style={styles.tagText}>Trending</Text></View>}
                        </View>
                        <Text style={styles.resultAddress} numberOfLines={1}>{store.address}</Text>
                        <Text style={styles.resultCats} numberOfLines={1}>{cats}</Text>
                        <View style={styles.metaRow}>
                          <View style={styles.metaItem}><MaterialIcons name="star" size={14} color="#f0c419" /><Text style={styles.metaText}>{store.rating}</Text></View>
                          <View style={styles.metaItem}><MaterialIcons name="location-on" size={14} color="#8b8b8b" /><Text style={styles.metaText}>{store.distance?.toFixed(1)}km</Text></View>
                          <View style={styles.metaItem}><Text style={styles.metaText}>{store.currency}{store.avg_cost} avg</Text></View>
                        </View>
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </View>
            ) : (
              <View style={styles.noResults}>
                <MaterialIcons name="search-off" size={48} color="#8b8b8b" />
                <Text style={styles.noResultsText}>No stores found</Text>
                <Text style={styles.noResultsSub}>Try searching with different keywords</Text>
              </View>
            )}
          </>
        ) : null}

        {/* Trending stores grid */}
        <Text style={[styles.sectionTitle, hasSearched && searchTerm ? { marginTop: 24 } : {}]}>
          Trending Stores
        </Text>

        <View style={styles.grid}>
          {trendingStores.map((store, i) => {
            const cats = store.categories?.map((c: any) => c.name).join(' • ') || '';
            return (
              <TouchableOpacity key={i} style={styles.gridCard} activeOpacity={0.8} onPress={() => goToStore(store.id)}>
                <View style={styles.gridImgBox}>
                  {store.img ? <Image source={{ uri: store.img }} style={styles.gridImg} /> : <View style={styles.imgPlaceholder}><MaterialIcons name="restaurant" size={32} color="#8b8b8b" /></View>}
                  <View style={styles.ratingTag}>
                    <MaterialIcons name="star" size={12} color="#fff" />
                    <Text style={styles.ratingTagText}>{store.rating}</Text>
                  </View>
                </View>
                <View style={styles.gridContent}>
                  <View style={styles.gridHeader}>
                    <Text style={styles.gridTitle} numberOfLines={1}>{store.name}</Text>
                    <View style={styles.distanceBox}>
                      <MaterialIcons name="location-on" size={12} color="#8b8b8b" />
                      <Text style={styles.distanceText}>{store.distance?.toFixed(1)}km</Text>
                    </View>
                  </View>
                  <Text style={styles.gridAddress} numberOfLines={1}>{store.address}</Text>
                  <Text style={styles.gridCats} numberOfLines={1}>{cats}</Text>
                  <View style={styles.priceRow}>
                    <Text style={styles.currency}>{store.currency}</Text>
                    <Text style={styles.avgCost}>{store.avg_cost}</Text>
                    <Text style={styles.avgLabel}>avg</Text>
                  </View>
                </View>
              </TouchableOpacity>
            );
          })}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.secondary },
  header: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, paddingHorizontal: 16, backgroundColor: COLORS.secondary, elevation: 3 },
  backBtn: { padding: 8, marginRight: 12 },
  searchWrapper: { flex: 1, backgroundColor: '#fff', borderRadius: 14, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10, elevation: 2, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.08, shadowRadius: 2 },
  searchIcon: { marginRight: 8 },
  input: { flex: 1, paddingVertical: 10, fontSize: 15, color: COLORS.text },
  loadingRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 20 },
  loadingText: { marginLeft: 10, fontSize: 14, color: '#666' },
  sectionTitle: { fontSize: 18, fontWeight: '700', marginTop: 18, marginLeft: 16, marginBottom: 5 },

  resultsList: { paddingHorizontal: 16, marginBottom: 8 },
  resultCard: { flexDirection: 'row', backgroundColor: '#fff', borderRadius: 14, padding: 12, alignItems: 'center', elevation: 2, marginBottom: 12, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.08, shadowRadius: 2 },
  resultImgBox: { marginRight: 12 },
  resultImg: { width: 90, height: 90, borderRadius: 12, resizeMode: 'cover' },
  imgPlaceholder: { width: 90, height: 90, borderRadius: 12, backgroundColor: '#f0f0f0', alignItems: 'center', justifyContent: 'center' },
  resultBody: { flex: 1 },
  resultHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  resultTitle: { fontSize: 16, fontWeight: '800', color: '#222', flex: 1, marginRight: 8 },
  tag: { backgroundColor: PRIMARY + '20', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
  tagText: { color: PRIMARY, fontWeight: '700', fontSize: 11 },
  resultAddress: { fontSize: 12, color: '#8b8b8b', marginBottom: 2 },
  resultCats: { color: '#7b7b7b', fontSize: 12, marginBottom: 8, lineHeight: 16 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  metaItem: { flexDirection: 'row', alignItems: 'center' },
  metaText: { marginLeft: 4, fontSize: 12, color: '#6b6b6b' },

  noResults: { alignItems: 'center', paddingVertical: 40, paddingHorizontal: 20 },
  noResultsText: { fontSize: 16, fontWeight: '600', color: '#666', marginTop: 12 },
  noResultsSub: { fontSize: 14, color: '#8b8b8b', marginTop: 4, textAlign: 'center' },

  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', paddingHorizontal: 16 },
  gridCard: { width: '48%', backgroundColor: '#fff', borderRadius: 16, padding: 12, marginTop: 16, elevation: 3, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4 },
  gridImgBox: { width: '100%', height: 120, borderRadius: 12, overflow: 'hidden', position: 'relative' },
  gridImg: { width: '100%', height: '100%', resizeMode: 'cover' },
  ratingTag: { position: 'absolute', top: 8, right: 8, backgroundColor: 'rgba(74,21,148,0.9)', flexDirection: 'row', alignItems: 'center', paddingHorizontal: 6, paddingVertical: 3, borderRadius: 12 },
  ratingTagText: { fontSize: 10, fontWeight: '600', color: '#fff', marginLeft: 2 },
  gridContent: { marginTop: 10 },
  gridHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  gridTitle: { fontSize: 14, fontWeight: '700', color: '#333', flex: 1, marginRight: 8 },
  distanceBox: { flexDirection: 'row', alignItems: 'center' },
  distanceText: { fontSize: 10, color: '#8b8b8b', marginLeft: 2, fontWeight: '500' },
  gridAddress: { fontSize: 11, color: '#666', marginBottom: 2 },
  gridCats: { fontSize: 11, color: '#8b8b8b', marginBottom: 8 },
  priceRow: { flexDirection: 'row', alignItems: 'center' },
  currency: { fontSize: 12, color: PRIMARY, fontWeight: '600' },
  avgCost: { fontSize: 14, fontWeight: '700', color: PRIMARY, marginLeft: 2 },
  avgLabel: { fontSize: 10, color: '#8b8b8b', marginLeft: 2 },
});
