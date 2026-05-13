import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, RefreshControl } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';

import { homepage } from '@/src/api/api';
import COLORS from '@/constants/colors';
import { Loader } from '@/components/service';

import Header from '@/components/home/Header';
import Headline from '@/components/home/Headline';
import SearchBar from '@/components/home/SearchBar';
import ImageSlider from '@/components/home/ImageSlider';
import CategoryChips from '@/components/home/CategoryChips';
import FeaturedCarousel from '@/components/home/FeaturedCarousel';
import RecommendedList from '@/components/home/RecommendedList';
import ActivePlanCard from '@/components/home/ActivePlanCard';
import BottomNav from '@/components/home/BottomNav';

const PRIMARY = COLORS.primary;

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const [apiData, setApiData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [activeFilter, setActiveFilter] = useState('all');
  const [filteredStores, setFilteredStores] = useState<any[]>([]);
  const [subscriptionData, setSubscriptionData] = useState<any>(null);

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    if (apiData?.stores) filterStores(activeFilter, apiData.stores);
  }, [activeFilter, apiData]);

  const getLocation = async () => {
    const stored = await AsyncStorage.getItem('@selected_location');
    if (stored) {
      const loc = JSON.parse(stored);
      return { lat: loc.latitude, lng: loc.longitude };
    }
    return { lat: 28.6139, lng: 77.209 };
  };

  const filterStores = (type: string, stores: any[]) => {
    let result = [...stores];
    if (type === 'trending') result = stores.filter(s => s.is_trend === 1);
    else if (type === 'new-arrival') result = [...stores].sort((a, b) => a.id.localeCompare(b.id));
    else if (type === 'by-rating') result = [...stores].sort((a, b) => b.rating - a.rating);
    else if (type === 'cheapest') result = [...stores].sort((a, b) => (parseInt(a.avg_cost) || 0) - (parseInt(b.avg_cost) || 0));
    setFilteredStores(result);
  };

  const fetchData = async () => {
    try {
      setLoading(true);
      const { lat, lng } = await getLocation();
      const userId = await AsyncStorage.getItem('user_id');
      const res = await homepage(lat, lng, userId || '');
      setApiData(res.data);
      setSubscriptionData(res.data.subscription);
      const d = res.data;
      if (d?.country?.length) await AsyncStorage.setItem('@countries', JSON.stringify(d.country));
      if (d?.term_link) await AsyncStorage.setItem('@term_link', d.term_link);
      if (d?.privacy_link) await AsyncStorage.setItem('@privacy_link', d.privacy_link);
      setError(null);
    } catch (e) {
      setError('Failed to load homepage');
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    try {
      setRefreshing(true);
      const { lat, lng } = await getLocation();
      const userId = await AsyncStorage.getItem('user_id');
      const res = await homepage(lat, lng, userId || '');
      setApiData(res.data);
      setSubscriptionData(res.data.subscription);
      const d = res.data;
      if (d?.country?.length) await AsyncStorage.setItem('@countries', JSON.stringify(d.country));
      if (d?.term_link) await AsyncStorage.setItem('@term_link', d.term_link);
      if (d?.privacy_link) await AsyncStorage.setItem('@privacy_link', d.privacy_link);
      setError(null);
    } catch {
      setError('Failed to refresh');
    } finally {
      setRefreshing(false);
    }
  };

  if (loading) return <Loader />;

  if (error || !apiData) {
    return (
      <View style={[styles.safe, { paddingTop: insets.top }]}>
        <StatusBar style="dark" />
        <View style={styles.errorWrap}>
          <Text style={styles.errorText}>{error || 'Something went wrong'}</Text>
          <TouchableOpacity style={styles.retryBtn} onPress={fetchData}>
            <Text style={styles.retryText}>Retry</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  const hasSubscription = Array.isArray(subscriptionData)
    ? subscriptionData.length > 0
    : subscriptionData && Object.keys(subscriptionData).length > 0;

  return (
    <View style={[styles.safe, { paddingTop: insets.top }]}>
      <StatusBar style="dark" />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 120 }}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[PRIMARY]} tintColor={PRIMARY} />
        }
      >
        <Header />
        <Headline />
        <SearchBar trendingStores={apiData.trending} />
        <ImageSlider banners={apiData.banners} />
        {hasSubscription && <ActivePlanCard subscription={subscriptionData} currency="INR" />}
        <CategoryChips categories={apiData.cates} />
        <FeaturedCarousel trending={apiData.trending} />
        <RecommendedList
          stores={filteredStores}
          activeFilter={activeFilter}
          onFilterChange={setActiveFilter}
        />
      </ScrollView>
      <BottomNav />
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.secondary },
  errorWrap: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
  errorText: { fontSize: 16, color: '#666', textAlign: 'center', marginBottom: 20 },
  retryBtn: { backgroundColor: PRIMARY, paddingHorizontal: 20, paddingVertical: 12, borderRadius: 8 },
  retryText: { color: '#fff', fontWeight: '600' },
});
