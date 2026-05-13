import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { MaterialIcons } from '@expo/vector-icons';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import { getCart, deleteCart } from '@/src/api/api';
import COLORS from '@/constants/colors';
import { Loader } from '@/components/service';

import CartItem from '@/components/cart/CartItem';
import SubscriptionStartDate from '@/components/cart/SubscriptionStartDate';
import DiscountCoupon from '@/components/cart/DiscountCoupon';
import SummaryRow from '@/components/cart/SummaryRow';

const PRIMARY = COLORS.primary;

export default function Cart() {
  const router = useRouter();
  const { cartNo: cartNoParam } = useLocalSearchParams<{ cartNo: string }>();

  const [cartData, setCartData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedDays, setSelectedDays] = useState<Record<string, string[]>>({});
  const [daySelectionError, setDaySelectionError] = useState('');
  const [selectedStartDate, setSelectedStartDate] = useState<Date | null>(null);
  const [couponCode, setCouponCode] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<any>(null);

  useEffect(() => {
    const fetchCartData = async () => {
      try {
        setLoading(true);
        const cartNumber = cartNoParam || await AsyncStorage.getItem('cart_no');
        if (!cartNumber) { setError('No cart found'); return; }

        const response = await getCart(cartNumber);
        setCartData(response.data);
        setError(null);

        const initialDays: Record<string, string[]> = {};
        response.data.cart.forEach((item: any) => { initialDays[item.id] = []; });
        setSelectedDays(initialDays);
      } catch {
        setError('Failed to load cart');
      } finally {
        setLoading(false);
      }
    };
    fetchCartData();
  }, [cartNoParam]);

  const toggleDay = (itemId: string, day: string) => {
    setSelectedDays(prev => {
      const itemDays = prev[itemId] || [];
      const newDays = itemDays.includes(day) ? itemDays.filter(d => d !== day) : [...itemDays, day];
      setSelectedStartDate(null);
      setDaySelectionError('');
      return { ...prev, [itemId]: newDays };
    });
  };

  const validateDaySelection = () => {
    for (const itemId in selectedDays) {
      if (!selectedDays[itemId]?.length) {
        setDaySelectionError('Please select at least one delivery day for each item');
        return false;
      }
    }
    if (!selectedStartDate) {
      setDaySelectionError('Please select a subscription start date');
      return false;
    }
    return true;
  };

  const getAllSelectedDays = () => {
    const allDays = new Set<string>();
    Object.values(selectedDays).forEach(days => days.forEach(d => allDays.add(d)));
    return Array.from(allDays);
  };

  const getAvailableDates = (): Date[] => {
    const allSelectedDays = getAllSelectedDays();
    if (!allSelectedDays.length) return [];

    const dayNameMap: Record<string, number> = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
    const selectedDayNumbers = allSelectedDays.map(d => dayNameMap[d]).filter(n => n !== undefined);

    const today = new Date();
    const nextMonth = new Date(today);
    nextMonth.setMonth(today.getMonth() + 1);

    const dates: Date[] = [];
    const current = new Date(today);
    current.setDate(today.getDate() + 1);

    while (current <= nextMonth) {
      if (selectedDayNumbers.includes(current.getDay())) dates.push(new Date(current));
      current.setDate(current.getDate() + 1);
    }
    return dates;
  };

  const formatDate = (date: Date) => {
    const formatted = date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
    const dayName = date.toLocaleDateString('en-US', { weekday: 'short' });
    return `${formatted} = ${dayName}`;
  };

  const formatSelectedDate = (date: Date) => {
    const formatted = date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
    const dayName = date.toLocaleDateString('en-US', { weekday: 'long' });
    return `${formatted}, ${dayName}`;
  };

  const getBaseTotal = () => parseFloat(cartData?.total || 0);
  const getDeliveryCharges = () => parseFloat(cartData?.d_charges || 0);
  const getTax = () => parseFloat(cartData?.tax_total || 0);

  const calculateDiscountAmount = (coupon: any, subtotal: number) => {
    if (!coupon || subtotal < (coupon.minAmount || 0)) return 0;
    return coupon.type === 'percentage'
      ? Math.min((subtotal * coupon.discount) / 100, subtotal * 0.5)
      : Math.min(coupon.discount, subtotal);
  };

  const getDiscountAmount = (coupon?: any) => calculateDiscountAmount(coupon || appliedCoupon, getBaseTotal());

  const getFinalTotal = () => {
    const discounted = getBaseTotal() - getDiscountAmount();
    return discounted + getDeliveryCharges() + getTax();
  };

  const checkUserAuthentication = async () => {
    try {
      const userToken = await AsyncStorage.getItem('user_token');
      const userId = await AsyncStorage.getItem('user_id');
      return !!(userToken && userId && userToken !== 'null' && userId !== 'null');
    } catch { return false; }
  };

  const saveCartDataTemporarily = async () => {
    const cartNo = cartNoParam || await AsyncStorage.getItem('cart_no');
    const cartDataWithDays = {
      ...cartData,
      cart: cartData.cart.map((item: any) => ({
        ...item,
        selectedDays: selectedDays[item.id] || [],
      })),
    };
    const tempData = {
      cartData: cartDataWithDays,
      selectedDays,
      selectedStartDate: selectedStartDate?.toISOString() || null,
      cartNo,
      appliedCoupon,
      discountAmount: getDiscountAmount(),
      subtotal: getBaseTotal(),
      finalTotal: getFinalTotal(),
      currency: cartData?.currency || '',
      store_lat: cartData?.store_lat,
      store_lng: cartData?.store_lng,
      max_km: cartData?.max_km,
      store_id: cartData?.store_id,
      timestamp: new Date().toISOString(),
    };
    await AsyncStorage.setItem('temp_checkout_data', JSON.stringify(tempData));
    await AsyncStorage.setItem('cartData', JSON.stringify(cartDataWithDays));
    if (cartNo) await AsyncStorage.setItem('cart_no', cartNo);
  };

  const handleCheckout = async () => {
    if (!validateDaySelection()) return;
    try {
      await saveCartDataTemporarily();
    } catch (e) {
      console.error('Failed to save cart data:', e);
    }

    const isLoggedIn = await checkUserAuthentication();
    if (isLoggedIn) {
      router.push('/checkout');
    } else {
      router.push('/login');
    }
  };

  const handleDeleteItem = async (itemId: string) => {
    try {
      const cartNumber = cartNoParam || await AsyncStorage.getItem('cart_no');
      if (!cartNumber) return;
      const response = await deleteCart(itemId, cartNumber);
      setCartData(response.data);
      const updatedDays: Record<string, string[]> = {};
      response.data.cart.forEach((item: any) => { updatedDays[item.id] = selectedDays[item.id] || []; });
      setSelectedDays(updatedDays);
    } catch (e) {
      console.error('Error deleting cart item:', e);
    }
  };

  if (loading) return <Loader />;

  if (!cartData?.cart?.length) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar style="dark" />
        <View style={styles.header}>
          <Pressable style={styles.backBtn} onPress={() => router.back()}>
            <MaterialIcons name="arrow-back" size={24} color="#333" />
          </Pressable>
          <Text style={styles.headerTitle}>My Cart</Text>
          <View style={{ width: 48 }} />
        </View>
        <View style={styles.emptyContainer}>
          <MaterialIcons name="shopping-cart" size={80} color="#ccc" />
          <Text style={styles.emptyText}>{error || 'Your cart is empty'}</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="dark" />

      <View style={styles.header}>
        <Pressable style={styles.backBtn} onPress={() => router.back()}>
          <MaterialIcons name="arrow-back" size={24} color="#333" />
        </Pressable>
        <Text style={styles.headerTitle}>My Cart</Text>
        <View style={{ width: 48 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {cartData.cart.map((item: any) => (
          <CartItem
            key={item.id}
            itemId={item.id}
            title={item.name}
            price={item.price}
            qty={item.qty}
            total={item.total}
            image={item.img}
            time={item.time}
            availableDays={cartData.days || []}
            selectedDays={selectedDays[item.id] || []}
            onToggleDay={toggleDay}
            onDelete={handleDeleteItem}
            category={item.category}
          />
        ))}

        <SubscriptionStartDate
          selectedDaysExist={getAllSelectedDays().length > 0}
          selectedStartDate={selectedStartDate}
          setSelectedStartDate={setSelectedStartDate}
          clearError={() => setDaySelectionError('')}
          getAvailableDates={getAvailableDates}
          formatDate={formatDate}
          formatSelectedDate={formatSelectedDate}
        />

        <DiscountCoupon
          cartData={cartData}
          appliedCoupon={appliedCoupon}
          setAppliedCoupon={setAppliedCoupon}
          couponCode={couponCode}
          setCouponCode={setCouponCode}
          getDiscountAmount={getDiscountAmount}
        />

        <View style={styles.summary}>
          <SummaryRow label="Subtotal" value={`${cartData.currency || ''}${getBaseTotal()}`} />
          {appliedCoupon && getDiscountAmount() > 0 && (
            <SummaryRow label="Discount" value={`-${cartData.currency || ''}${getDiscountAmount()}`} green />
          )}
          {cartData.taxes?.map((tax: any, i: number) => (
            <SummaryRow key={i} label={tax.name} value={`${cartData.currency || ''}${tax.amount}`} />
          ))}
          {parseFloat(cartData.d_charges) > 0 && (
            <SummaryRow label="Delivery Fee" value={`${cartData.currency}${cartData.d_charges}`} />
          )}
          <View style={styles.divider} />
          <SummaryRow label="Total" value={`${cartData.currency || ''}${getFinalTotal()}`} bold />
        </View>
      </ScrollView>

      <View style={styles.footer}>
        {daySelectionError ? (
          <View style={styles.errorContainer}>
            <MaterialIcons name="error" size={20} color="#ff4444" />
            <Text style={styles.errorText}>{daySelectionError}</Text>
          </View>
        ) : null}
        <View style={styles.footerContent}>
          <View>
            <Text style={styles.footerLabel}>Total Amount</Text>
            <Text style={styles.footerTotal}>{cartData.currency || ''}{getFinalTotal()}</Text>
          </View>
          <Pressable style={styles.checkoutBtn} onPress={handleCheckout}>
            <Text style={styles.checkoutText}>Proceed to Checkout</Text>
            <MaterialIcons name="arrow-forward" size={22} color="#fff" />
          </Pressable>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.secondary },
  header: { flexDirection: 'row', alignItems: 'center', padding: 16, backgroundColor: '#fff' },
  backBtn: { width: 48, height: 48, justifyContent: 'center', alignItems: 'center' },
  headerTitle: { flex: 1, textAlign: 'center', fontSize: 18, fontWeight: '700' },
  content: { padding: 16, paddingBottom: 160 },
  emptyContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  emptyText: { marginTop: 16, fontSize: 16, color: '#666', textAlign: 'center' },
  errorContainer: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#ffebee', padding: 8, marginBottom: 12, borderRadius: 6, borderLeftWidth: 3, borderLeftColor: '#ff4444' },
  errorText: { marginLeft: 8, fontSize: 14, color: '#ff4444', fontWeight: '500' },
  summary: { borderWidth: 1, borderStyle: 'dashed', borderColor: '#ccc', borderRadius: 12, padding: 14, marginTop: 20 },
  divider: { height: 1, backgroundColor: '#eee', marginVertical: 8 },
  footer: { position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: '#fff', padding: 16 },
  footerContent: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  footerLabel: { fontSize: 12, color: '#777' },
  footerTotal: { fontSize: 22, fontWeight: '700' },
  checkoutBtn: { flexDirection: 'row', alignItems: 'center', backgroundColor: PRIMARY, paddingHorizontal: 20, paddingVertical: 12, borderRadius: 12, gap: 8 },
  checkoutText: { color: '#fff', fontWeight: '700', fontSize: 16 },
});
