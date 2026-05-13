import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Alert, Switch, Pressable, ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import { getDelivery, skipDelivery } from '@/src/api/api';
import { Loader } from '@/components/service';
import COLORS from '@/constants/colors';

const PRIMARY = COLORS.primary;

function formatDate(dateStr: string) {
  const date = new Date(dateStr);
  const day = date.getDate().toString().padStart(2, '0');
  const month = date.toLocaleString('en-US', { month: 'short' });
  const year = date.getFullYear();
  return `${day}-${month}-${year}`;
}

export default function DeliveryScreen() {
  const router = useRouter();
  const { order_id } = useLocalSearchParams<{ order_id: string }>();

  const [loading, setLoading] = useState(true);
  const [deliveryData, setDeliveryData] = useState<any>(null);
  const [activeCategory, setActiveCategory] = useState('');

  useEffect(() => {
    if (!order_id) return;
    (async () => {
      try {
        const data = await getDelivery(order_id);
        setDeliveryData(data.data);
        if (data.data?.items?.length > 0) {
          setActiveCategory(data.data.items[0].name);
        }
      } catch {
        Alert.alert('Error', 'Failed to load delivery schedule');
      } finally {
        setLoading(false);
      }
    })();
  }, [order_id]);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <StatusBar style="dark" backgroundColor="#fff" />

      <View style={styles.header}>
        <Pressable style={styles.backBtn} onPress={() => router.back()}>
          <MaterialIcons name="arrow-back" size={24} color="#333" />
        </Pressable>
        <Text style={styles.headerTitle}>Delivery Schedule</Text>
        <View style={{ width: 48 }} />
      </View>

      {loading ? (
        <Loader />
      ) : (
        <>
          <CategoryTabs
            items={deliveryData?.items}
            active={activeCategory}
            onActiveChange={setActiveCategory}
          />
          <ScrollView style={styles.body} showsVerticalScrollIndicator={false}>
            <DeliveryDates
              deliveryData={deliveryData}
              activeCategory={activeCategory}
              onUpdate={setDeliveryData}
            />
          </ScrollView>
        </>
      )}
    </SafeAreaView>
  );
}

/* ------------------------------------------------------------------ */
/* Category Tabs + Summary Card                                        */
/* ------------------------------------------------------------------ */

function CategoryTabs({ items, active, onActiveChange }: {
  items: any[]; active: string; onActiveChange: (v: string) => void;
}) {
  const categories = items?.map(i => i.name) || [];
  const selected = items?.find(i => i.name === active);

  return (
    <View style={{ backgroundColor: '#fff' }}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.tabRow}
      >
        {categories.map(cat => (
          <TouchableOpacity
            key={cat}
            style={[styles.chip, active === cat && styles.chipActive]}
            onPress={() => onActiveChange(cat)}
          >
            <Text style={[styles.chipText, active === cat && styles.chipTextActive]}>{cat}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {selected && (
        <View style={styles.summaryCard}>
          <View style={styles.summaryRow}>
            <View>
              <Text style={styles.summaryMuted}>Subscription Period</Text>
              <Text style={styles.summaryPeriod}>
                {formatDate(selected.start_date)} → {formatDate(selected.end_date)}
              </Text>
              {selected.meal_type && (
                <Text style={styles.summaryMealType}>{selected.meal_type}</Text>
              )}
            </View>
            <MaterialIcons name="calendar-today" size={26} color="#fff" />
          </View>
        </View>
      )}
    </View>
  );
}

/* ------------------------------------------------------------------ */
/* Delivery Dates List                                                  */
/* ------------------------------------------------------------------ */

function DeliveryDates({ deliveryData, activeCategory, onUpdate }: {
  deliveryData: any; activeCategory: string; onUpdate: (d: any) => void;
}) {
  const [showPast, setShowPast] = useState(true);
  const [skipping, setSkipping] = useState<string | null>(null);

  const today = new Date().toISOString().split('T')[0];
  const selected = deliveryData?.delivery?.find((d: any) => d.name === activeCategory);
  let deliveries: any[] = selected?.delivery || [];
  if (!showPast) {
    deliveries = deliveries.filter((d: any) => d.delivery_status === 'scheduled');
  }

  const handleSkip = (del: any) => {
    Alert.alert(
      'Skip Delivery',
      'Are you sure you want to skip this delivery? 1 day in your subscription will be extended.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Yes Skip',
          style: 'destructive',
          onPress: async () => {
            setSkipping(del.id);
            try {
              const res = await skipDelivery(del.order_id, del.id);
              Alert.alert('Success', 'Delivery skipped successfully.');
              if (res.data) onUpdate(res.data);
            } catch {
              Alert.alert('Error', 'Failed to skip delivery.');
            } finally {
              setSkipping(null);
            }
          },
        },
      ]
    );
  };

  if (deliveries.length === 0) {
    return (
      <View style={styles.emptyBox}>
        <MaterialIcons name="local-shipping" size={52} color="#ddd" />
        <Text style={styles.emptyText}>No deliveries found</Text>
      </View>
    );
  }

  return (
    <View style={styles.datesContainer}>
      <View style={styles.datesHeader}>
        <Text style={styles.datesTitle}>Deliveries</Text>
        <View style={styles.toggleRow}>
          <Text style={styles.toggleLabel}>{showPast ? 'Hide Past' : 'Show Past'}</Text>
          <Switch
            value={showPast}
            onValueChange={setShowPast}
            trackColor={{ false: '#ccc', true: PRIMARY + '80' }}
            thumbColor={showPast ? PRIMARY : '#f4f3f4'}
          />
        </View>
      </View>

      {deliveries.map((del: any, idx: number) => {
        const status = del.delivery_status;
        let iconName: string, iconColor: string, subText: string;
        let canSkip = false;

        switch (status) {
          case 'delivered':
            iconName = 'check-circle';
            iconColor = '#16A34A';
            subText = `Delivered on ${formatDate(del.status_date || del.delivery_date)}`;
            break;
          case 'skipped':
            iconName = 'remove-circle-outline';
            iconColor = '#EF4444';
            subText = `Skipped on ${formatDate(del.status_date || del.delivery_date)}`;
            break;
          default:
            iconName = 'event';
            iconColor = PRIMARY;
            subText = del.d_time || 'Scheduled';
            canSkip = del.delivery_date !== today;
        }

        return (
          <View key={idx} style={styles.dateCard}>
            <MaterialIcons name={iconName as any} size={28} color={iconColor} />
            <View style={{ flex: 1 }}>
              <Text style={styles.dateText}>{formatDate(del.delivery_date)}</Text>
              <Text style={styles.dateSub}>{subText}</Text>
            </View>
            {canSkip && (
              skipping === del.id
                ? <ActivityIndicator size="small" color={PRIMARY} />
                : (
                  <TouchableOpacity style={styles.skipBtn} onPress={() => handleSkip(del)}>
                    <Text style={styles.skipText}>Skip</Text>
                  </TouchableOpacity>
                )
            )}
          </View>
        );
      })}
    </View>
  );
}

/* ------------------------------------------------------------------ */

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#fff' },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 4, paddingVertical: 4, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#f0f0f0' },
  backBtn: { width: 48, height: 48, justifyContent: 'center', alignItems: 'center' },
  headerTitle: { flex: 1, textAlign: 'center', fontSize: 18, fontWeight: '700', color: '#130e1b' },
  body: { flex: 1, backgroundColor: COLORS.secondary },

  tabRow: { paddingHorizontal: 16, paddingVertical: 12, gap: 8 },
  chip: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, backgroundColor: COLORS.secondary },
  chipActive: { backgroundColor: PRIMARY },
  chipText: { fontSize: 14, fontWeight: '600', color: '#555' },
  chipTextActive: { color: '#fff' },

  summaryCard: { margin: 16, padding: 20, borderRadius: 24, backgroundColor: PRIMARY },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  summaryMuted: { color: 'rgba(255,255,255,0.7)', fontSize: 13 },
  summaryPeriod: { color: '#fff', fontSize: 18, fontWeight: '700', marginTop: 4 },
  summaryMealType: { color: 'rgba(255,255,255,0.75)', fontSize: 13, fontWeight: '600', marginTop: 4 },

  datesContainer: { padding: 16, paddingBottom: 40 },
  datesHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 },
  datesTitle: { fontSize: 18, fontWeight: '700', color: '#130e1b' },
  toggleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  toggleLabel: { fontSize: 13, fontWeight: '600', color: '#555' },

  dateCard: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#fff', padding: 16, borderRadius: 18, marginBottom: 12 },
  dateText: { fontSize: 15, fontWeight: '700', color: '#130e1b' },
  dateSub: { fontSize: 13, color: '#777', marginTop: 3 },
  skipBtn: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 10, borderWidth: 1.5, borderColor: '#e0e0e0' },
  skipText: { fontWeight: '700', color: '#555', fontSize: 13 },

  emptyBox: { alignItems: 'center', paddingVertical: 60, gap: 12 },
  emptyText: { fontSize: 15, color: '#aaa', fontWeight: '500' },
});
