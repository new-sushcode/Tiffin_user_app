import { MaterialIcons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useState } from 'react';
import {
  Alert, ImageBackground,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Loader } from '@/components/service';
import COLORS from '@/constants/colors';
import { getSubscription, subscriptionCancel, subscriptionPause, subscriptionResume } from '@/src/api/api';

const PRIMARY = COLORS.primary;
type FilterKey = 'active' | 'paused' | 'cancelled' | 'completed';

export default function SubscriptionScreen() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [currency, setCurrency] = useState('₹');
  const [data, setData] = useState<{ active: any[]; paused: any[]; cancel: any[]; complete: any[] }>({
    active: [], paused: [], cancel: [], complete: [],
  });
  const [filter, setFilter] = useState<FilterKey>('active');

  const loadData = async () => {
    try {
      const userId = await AsyncStorage.getItem('user_id');
      if (!userId) { router.replace('/login' as any); return; }
      const res = await getSubscription(userId);
      if (res.data) {
        setData({
          active: res.data.active || [],
          paused: res.data.paused || [],
          cancel: res.data.cancel || [],
          complete: res.data.complete || [],
        });
        setCurrency(res.data.currency || '₹');
      }
    } catch {
      Alert.alert('Error', 'Failed to load subscriptions');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, []);

  const handleUpdate = (res: any) => {
    if (res.data) {
      setData({
        active: res.data.active || [],
        paused: res.data.paused || [],
        cancel: res.data.cancel || [],
        complete: res.data.complete || [],
      });
      setCurrency(res.data.currency || currency);
    }
  };

  if (loading) return <Loader />;

  const FILTERS: { key: FilterKey; label: string }[] = [
    { key: 'active', label: 'Active' },
    { key: 'paused', label: 'Paused' },
    { key: 'cancelled', label: 'Cancelled' },
    { key: 'completed', label: 'Completed' },
  ];

  const listMap: Record<FilterKey, any[]> = {
    active: data.active,
    paused: data.paused,
    cancelled: data.cancel,
    completed: data.complete,
  };

  const currentList = listMap[filter];

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <StatusBar style="dark" backgroundColor="#fff" />

      <View style={styles.header}>
        <Pressable style={styles.backBtn} onPress={() => router.canGoBack() ? router.back() : router.replace('/(tabs)' as any)}>
          <MaterialIcons name="arrow-back" size={24} color="#333" />
        </Pressable>
        <Text style={styles.headerTitle}>My Subscriptions</Text>
        <View style={{ width: 48 }} />
      </View>

      {/* Filter chips */}
      <View style={styles.filterWrap}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterRow}>
          {FILTERS.map(f => (
            <TouchableOpacity
              key={f.key}
              style={[styles.chip, filter === f.key && styles.chipActive]}
              onPress={() => setFilter(f.key)}
            >
              <Text style={[styles.chipText, filter === f.key && styles.chipTextActive]}>{f.label}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      <ScrollView style={styles.body} contentContainerStyle={styles.content}>
        {currentList.length === 0 ? (
          <View style={styles.emptyBox}>
            <MaterialIcons name="receipt-long" size={64} color="#ddd" />
            <Text style={styles.emptyText}>No {filter} subscriptions</Text>
          </View>
        ) : filter === 'active' ? (
          currentList.map((sub, i) => (
            <ActiveCard key={i} subscription={sub} currency={currency} onUpdate={handleUpdate} />
          ))
        ) : (
          currentList.map((sub, i) => (
            <PausedCard
              key={i}
              subscription={sub}
              currency={currency}
              statusText={filter === 'paused' ? 'Paused' : filter === 'cancelled' ? 'Cancelled' : 'Completed'}
              icon={filter === 'paused' ? 'pause-circle-filled' : filter === 'cancelled' ? 'cancel' : 'check-circle'}
              iconColor={filter === 'paused' ? '#F59E0B' : filter === 'cancelled' ? '#EF4444' : PRIMARY}
              onUpdate={filter === 'paused' ? handleUpdate : undefined}
            />
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

/* ------------------------------------------------------------------ */

function ActiveCard({ subscription: sub, currency, onUpdate }: { subscription: any; currency: string; onUpdate: (r: any) => void }) {
  const router = useRouter();
  const [imgError, setImgError] = useState(false);
  const [pausing, setPausing] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  const handlePause = () => {
    Alert.alert('Pause Subscription', 'Are you sure you want to pause this subscription?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Pause', onPress: async () => {
          setPausing(true);
          try {
            const userId = await AsyncStorage.getItem('user_id');
            if (!userId) return;
            const res = await subscriptionPause(userId, sub.order_id);
            Alert.alert('Success', 'Subscription paused successfully');
            onUpdate(res);
          } catch {
            Alert.alert('Error', 'Failed to pause subscription');
          } finally { setPausing(false); }
        }
      }
    ]);
  };

  const handleCancel = () => {
    Alert.alert('Cancel Subscription', 'Are you sure? This cannot be undone.\n\nAny pending amount will be credited to your wallet.', [
      { text: 'Keep Subscription', style: 'cancel' },
      {
        text: 'Yes Cancel it', style: 'destructive', onPress: async () => {
          setCancelling(true);
          try {
            const userId = await AsyncStorage.getItem('user_id');
            if (!userId) return;
            const res = await subscriptionCancel(userId, sub.order_id);
            Alert.alert('Success', 'Subscription cancelled successfully');
            onUpdate(res);
          } catch {
            Alert.alert('Error', 'Failed to cancel subscription');
          } finally { setCancelling(false); }
        }
      }
    ]);
  };

  return (
    <View style={styles.cardWrap}>
      <Text style={styles.sectionLabel}>Active Subscription</Text>
      <View style={styles.card}>
        {imgError || !sub.img ? (
          <View style={[styles.banner, { backgroundColor: COLORS.secondary, justifyContent: 'center', alignItems: 'center' }]}>
            <MaterialIcons name="restaurant" size={40} color={PRIMARY} />
          </View>
        ) : (
          <ImageBackground
            source={{ uri: sub.img }}
            style={styles.banner}
            imageStyle={{ borderTopLeftRadius: 16, borderTopRightRadius: 16 }}
            onError={() => setImgError(true)}
          >
            <View style={StyleSheet.absoluteFillObject as any} />
          </ImageBackground>
        )}

        <View style={styles.cardBody}>
          <View style={styles.row}>
            <View style={styles.iconBox}>
              <MaterialIcons name="restaurant" size={24} color={PRIMARY} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.planName}>{sub.store}</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4 }}>
                <View style={styles.dot} />
                <Text style={styles.activeText}>Active</Text>
              </View>
            </View>
            <Text style={styles.price}>{sub.total}</Text>
          </View>

          <View style={styles.divider} />

          <View style={{ flexDirection: 'row' }}>
            <MaterialIcons name="location-on" size={16} color="#888" />
            <View style={{ marginLeft: 8, flex: 1 }}>
              <Text style={styles.infoLabel}>Delivery Address <Text style={styles.badge}>{sub.address_type}</Text></Text>
              <Text style={styles.infoValue} numberOfLines={2}>{sub.address}</Text>
            </View>
          </View>

          <View style={styles.divider} />

          {(sub.items || []).map((item: any, idx: number) => (
            <View key={idx}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <View style={{ flexDirection: 'row', flex: 1 }}>
                  <MaterialIcons name="restaurant-menu" size={16} color="#888" />
                  <View style={{ marginLeft: 8 }}>
                    <Text style={styles.infoLabel}>{item.name}</Text>
                    <Text style={styles.infoValue}>From {item.start} To {item.end}</Text>
                  </View>
                </View>
                <Text style={styles.infoLabel}>{item.type}</Text>
              </View>
              {idx < sub.items.length - 1 && <View style={styles.divider} />}
            </View>
          ))}

          {/* Manage button */}
          <TouchableOpacity
            style={styles.manageBtn}
            onPress={() => router.push({ pathname: '/delivery', params: { order_id: sub.order_id } } as any)}
          >
            <MaterialIcons name="local-shipping" size={18} color={PRIMARY} />
            <Text style={styles.manageBtnText}>View Delivery Schedule</Text>
            <MaterialIcons name="chevron-right" size={18} color={PRIMARY} />
          </TouchableOpacity>

          <View style={styles.footerActions}>
            <TouchableOpacity onPress={handlePause} disabled={pausing}>
              <Text style={styles.linkGray}>{pausing ? 'Pausing...' : 'Pause'}</Text>
            </TouchableOpacity>
            <Text style={styles.sep}>|</Text>
            <TouchableOpacity onPress={handleCancel} disabled={cancelling}>
              <Text style={[styles.linkGray, { color: '#EF4444' }]}>{cancelling ? 'Cancelling...' : 'Cancel'}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </View>
  );
}

function PausedCard({ subscription: sub, currency, statusText, icon, iconColor, onUpdate }: {
  subscription: any; currency: string; statusText: string;
  icon: string; iconColor: string; onUpdate?: (r: any) => void;
}) {
  const router = useRouter();
  const [resuming, setResuming] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  const iconBg = statusText === 'Paused' ? '#FEF3C7' : statusText === 'Cancelled' ? '#FEE2E2' : '#E0F2FE';

  const handleResume = () => {
    Alert.alert('Resume Subscription', 'Resume this subscription?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Resume', onPress: async () => {
          setResuming(true);
          try {
            const userId = await AsyncStorage.getItem('user_id');
            if (!userId) return;
            const res = await subscriptionResume(userId, sub.order_id);
            Alert.alert('Success', 'Subscription resumed successfully');
            if (onUpdate) onUpdate(res);
          } catch {
            Alert.alert('Error', 'Failed to resume subscription');
          } finally { setResuming(false); }
        }
      }
    ]);
  };

  const handleCancel = () => {
    Alert.alert('Cancel Subscription', 'This cannot be undone.', [
      { text: 'Keep', style: 'cancel' },
      {
        text: 'Cancel it', style: 'destructive', onPress: async () => {
          setCancelling(true);
          try {
            const userId = await AsyncStorage.getItem('user_id');
            if (!userId) return;
            const res = await subscriptionCancel(userId, sub.order_id);
            Alert.alert('Success', 'Subscription cancelled');
            if (onUpdate) onUpdate(res);
          } catch {
            Alert.alert('Error', 'Failed to cancel');
          } finally { setCancelling(false); }
        }
      }
    ]);
  };

  return (
    <View style={styles.cardWrap}>
      <Text style={[styles.sectionLabel, { textTransform: 'uppercase', letterSpacing: 1, fontSize: 12 }]}>{statusText} Subscription</Text>
      <View style={styles.card}>
        <View style={styles.cardBody}>
          <View style={styles.row}>
            <View style={[styles.iconBox, { backgroundColor: iconBg }]}>
              <MaterialIcons name={icon as any} size={22} color={iconColor} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.planName}>{sub.store}</Text>
              <Text style={{ fontSize: 12, color: '#888', marginTop: 2 }}>{statusText}</Text>
              {sub.status_date && <Text style={{ fontSize: 11, color: '#aaa' }}>{statusText} on {sub.status_date}</Text>}
              {statusText === 'Cancelled' && sub.refund && (
                <Text style={{ fontSize: 12, color: '#16A34A', fontWeight: '600' }}>Refund: {sub.refund}</Text>
              )}
            </View>
            <Text style={styles.price}>{sub.total}</Text>
          </View>

          {statusText === 'Paused' && (
            <TouchableOpacity style={styles.resumeBtn} onPress={handleResume} disabled={resuming}>
              <Text style={styles.resumeBtnText}>{resuming ? 'Resuming...' : 'Resume Subscription'}</Text>
            </TouchableOpacity>
          )}

          {(sub.items || []).length > 0 && (
            <View style={{ marginTop: 16 }}>
              {sub.items.map((item: any, idx: number) => (
                <View key={idx}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 }}>
                    <View style={{ flexDirection: 'row', flex: 1 }}>
                      <MaterialIcons name="restaurant-menu" size={16} color="#888" />
                      <View style={{ marginLeft: 8 }}>
                        <Text style={styles.infoLabel}>{item.name}</Text>
                        <Text style={styles.infoValue}>From {item.start} To {item.end}</Text>
                      </View>
                    </View>
                    <Text style={styles.infoLabel}>{item.type}</Text>
                  </View>
                  {idx < sub.items.length - 1 && <View style={styles.divider} />}
                </View>
              ))}
            </View>
          )}

          {/* Delivery history button */}
          <TouchableOpacity
            style={styles.manageBtn}
            onPress={() => router.push({ pathname: '/delivery', params: { order_id: sub.order_id } } as any)}
          >
            <MaterialIcons name="local-shipping" size={18} color={PRIMARY} />
            <Text style={styles.manageBtnText}>View Delivery History</Text>
            <MaterialIcons name="chevron-right" size={18} color={PRIMARY} />
          </TouchableOpacity>

          {statusText === 'Paused' && (
            <View style={styles.footerActions}>
              <TouchableOpacity onPress={handleResume} disabled={resuming}>
                <Text style={styles.linkGray}>{resuming ? 'Resuming...' : 'Resume'}</Text>
              </TouchableOpacity>
              <Text style={styles.sep}>|</Text>
              <TouchableOpacity onPress={handleCancel} disabled={cancelling}>
                <Text style={[styles.linkGray, { color: '#EF4444' }]}>{cancelling ? 'Cancelling...' : 'Cancel'}</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </View>
    </View>
  );
}

/* ------------------------------------------------------------------ */

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#fff' },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 4, paddingVertical: 4, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#f0f0f0' },
  backBtn: { width: 48, height: 48, justifyContent: 'center', alignItems: 'center' },
  headerTitle: { flex: 1, textAlign: 'center', fontSize: 18, fontWeight: '700', color: '#130e1b' },

  filterWrap: { backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#f0f0f0' },
  filterRow: { paddingHorizontal: 16, paddingVertical: 12, gap: 8 },
  chip: { backgroundColor: COLORS.secondary, paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20 },
  chipActive: { backgroundColor: PRIMARY },
  chipText: { fontSize: 14, fontWeight: '600', color: '#555' },
  chipTextActive: { color: '#fff' },

  body: { flex: 1, backgroundColor: COLORS.secondary },
  content: { padding: 16, paddingBottom: 40 },

  emptyBox: { alignItems: 'center', paddingVertical: 60, gap: 12 },
  emptyText: { fontSize: 16, color: '#aaa', fontWeight: '500' },

  cardWrap: { marginBottom: 24 },
  sectionLabel: { fontSize: 14, fontWeight: '700', color: '#555', marginBottom: 10 },
  card: { backgroundColor: '#fff', borderRadius: 16, borderWidth: 1, borderColor: '#e8e8e8', overflow: 'hidden' },
  banner: { height: 90 },
  cardBody: { padding: 16 },
  row: { flexDirection: 'row', alignItems: 'center' },
  iconBox: { width: 48, height: 48, borderRadius: 12, backgroundColor: '#EEE6F7', justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  planName: { fontSize: 16, fontWeight: '700', color: '#130e1b' },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#16A34A', marginRight: 6 },
  activeText: { fontSize: 12, fontWeight: '700', color: '#16A34A' },
  price: { fontSize: 17, fontWeight: '700', color: '#130e1b' },
  divider: { height: 1, backgroundColor: '#f0f0f0', marginVertical: 12 },
  infoLabel: { fontSize: 13, fontWeight: '600', color: '#130e1b' },
  infoValue: { fontSize: 12, color: '#888', marginTop: 4 },
  badge: { fontSize: 12, fontWeight: '700', color: PRIMARY },
  footerActions: { flexDirection: 'row', justifyContent: 'flex-end', marginTop: 12, gap: 8 },
  linkGray: { fontSize: 12, fontWeight: '700', color: '#888' },
  sep: { color: '#ccc' },
  resumeBtn: { marginTop: 12, paddingVertical: 10, borderRadius: 10, backgroundColor: COLORS.secondary, alignItems: 'center' },
  resumeBtnText: { fontSize: 14, fontWeight: '700', color: PRIMARY },
  manageBtn: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderRadius: 12, borderWidth: 1, borderColor: '#e8e8e8', paddingHorizontal: 12, marginTop: 12 },
  manageBtnText: { flex: 1, marginLeft: 8, fontWeight: '600', color: '#130e1b', fontSize: 14 },
});
