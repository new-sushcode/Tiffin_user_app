import { MaterialIcons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { StripeProvider } from '@stripe/stripe-react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator, Alert, Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Loader } from '@/components/service';
import COLORS from '@/constants/colors';
import { useRazorpayPayment } from '@/hooks/useRazorpayPayment';
import { useStripePayment } from '@/hooks/useStripePayment';
import { getAccount, placeOrder } from '@/src/api/api';

import BillDetails from '@/components/checkout/BillDetails';
import DeliveryAddressCard from '@/components/checkout/DeliveryAddressCard';
import OrderSummary from '@/components/checkout/OrderSummary';
import PaymentMethod from '@/components/checkout/PaymentMethod';

const PRIMARY = COLORS.primary;

/* ------------------------------------------------------------------ */
/* Inner component — must be inside StripeProvider to call useStripe  */
/* ------------------------------------------------------------------ */
function CheckoutContent() {
  const router = useRouter();
  const { payWithStripe } = useStripePayment();
  const { payWithRazorpay } = useRazorpayPayment();

  const [paymentMethod, setPaymentMethod] = useState('card');
  const [cartData, setCartData] = useState<any>(null);
  const [deliveryAddress, setDeliveryAddress] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [storeData, setStoreData] = useState<any>(null);
  const [isDeliverable, setIsDeliverable] = useState(true);
  const [placingOrder, setPlacingOrder] = useState(false);
  const [orderError, setOrderError] = useState(false);
  const [userData, setUserData] = useState<any>({});
  const [keys, setKeys] = useState<any>({});

  /* ---------- Helpers ---------- */

  const calcDistance = (lat1: number, lon1: number, lat2: number, lon2: number) => {
    const R = 6371;
    const dLat = ((lat2 - lat1) * Math.PI) / 180;
    const dLon = ((lon2 - lon1) * Math.PI) / 180;
    const a = Math.sin(dLat / 2) ** 2 +
      Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLon / 2) ** 2;
    return R * (2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
  };

  const validateDeliveryArea = async (address: any, store: any) => {
    if (!address?.lat || !address?.lng || !store?.store_lat || !store?.store_lng) {
      setIsDeliverable(true);
      return true;
    }
    const distance = calcDistance(
      parseFloat(address.lat), parseFloat(address.lng),
      parseFloat(store.store_lat), parseFloat(store.store_lng),
    );
    const maxKm = parseFloat(store.max_km) || 50;
    if (distance > maxKm) {
      setIsDeliverable(false);
      Alert.alert(
        'Delivery Not Available',
        `Maximum delivery range is ${maxKm} km but your address is ${distance.toFixed(1)} km away.`,
        [{ text: 'Change Address', onPress: () => router.push('/address' as any) }],
      );
      return false;
    }
    setIsDeliverable(true);
    return true;
  };

  /* ---------- Load ---------- */

  const loadData = async () => {
    setLoading(true);
    const userId = await AsyncStorage.getItem('user_id');
    if (!userId) {
      Alert.alert('Login Required', 'Please login to continue.');
      router.replace('/login' as any);
      return;
    }

    try {
      const accountRes = await getAccount(userId);
      setUserData(accountRes.data?.user || {});
      setKeys(accountRes.data?.keys || {});
    } catch {}

    const saved = await AsyncStorage.getItem('cartData');
    const parsed = saved ? JSON.parse(saved) : null;
    setCartData(parsed);

    const tempStr = await AsyncStorage.getItem('temp_checkout_data');
    const temp = tempStr ? JSON.parse(tempStr) : null;
    const store = parsed?.store_lat ? {
      store_lat: parsed.store_lat,
      store_lng: parsed.store_lng,
      max_km: parsed.max_km,
      store_id: parsed.store_id,
    } : temp;
    setStoreData(store);

    const addrStr = await AsyncStorage.getItem('delivery_address');
    const addr = addrStr ? JSON.parse(addrStr) : null;
    setDeliveryAddress(addr);

    if (addr && store) await validateDeliveryArea(addr, store);
    setLoading(false);
  };

  useEffect(() => { loadData(); }, []);

  useFocusEffect(
    React.useCallback(() => {
      AsyncStorage.getItem('delivery_address').then(async s => {
        const addr = s ? JSON.parse(s) : null;
        setDeliveryAddress(addr);
        if (addr && storeData) await validateDeliveryArea(addr, storeData);
      });
    }, [storeData]),
  );

  useEffect(() => {
    if (userData?.c_wallet != null) {
      const temp = AsyncStorage.getItem('temp_checkout_data').then(s => {
        if (!s) return;
        const d = JSON.parse(s);
        if ((userData.c_wallet || 0) >= (d.finalTotal || 0)) {
          setPaymentMethod('wallet');
        }
      });
    }
  }, [userData]);

  /* ---------- Place Order ---------- */

  const getTempData = async () => {
    const s = await AsyncStorage.getItem('temp_checkout_data');
    return s ? JSON.parse(s) : {};
  };

  const handlePlaceOrder = async () => {
    if (!deliveryAddress) { Alert.alert('Missing Address', 'Please select a delivery address.'); return; }
    if (!isDeliverable) { Alert.alert('Delivery Not Available', 'Please select a different address.'); return; }
    if (placingOrder) return;

    setPlacingOrder(true);
    setOrderError(false);

    try {
      const userId = await AsyncStorage.getItem('user_id');
      if (!userId) { Alert.alert('Login Required', 'Please login to continue.'); return; }

      const temp = await getTempData();
      const { finalTotal = 0, subtotal = 0, discountAmount = 0, appliedCoupon, selectedStartDate, selectedDays = {} } = temp;

      const walletBalance = userData?.c_wallet || 0;
      const amountToCharge = Math.max(0, finalTotal - walletBalance);

      if (walletBalance < finalTotal) {
        if (paymentMethod === 'card') {
          const ok = await payWithStripe({ amount: amountToCharge, userId, wallet: true });
          if (!ok) { setPlacingOrder(false); return; }
        } else if (paymentMethod === 'upi') {
          const ok = await payWithRazorpay({
            amount: amountToCharge,
            user: { id: userId, name: userData.name, email: userData.email, phone: userData.phone },
            razorpayKey: keys.razorpay_key,
            wallet: true,
          });
          if (!ok) { setPlacingOrder(false); return; }
        }
      }

      const item_id: any[] = [], meal_type: any[] = [], price: any[] = [], qty: any[] = [], days: any[] = [];
      cartData.cart.forEach((item: any) => {
        item_id.push(item.id);
        meal_type.push(item.meal_type || item.type || 'lunch');
        price.push(parseFloat(item.cal_price || item.price || item.count_price || 0));
        qty.push(parseInt(item.qty || 1));
        days.push((item.selectedDays || selectedDays[item.id] || []).join(','));
      });

      const orderData: any = {
        store_id: cartData.store_id || storeData?.store_id,
        user_id: userId,
        address_id: deliveryAddress.address_id || deliveryAddress.id,
        sub_total: subtotal || 0,
        d_fee: parseFloat(cartData.d_charges || 0),
        tax: parseFloat(cartData.tax_total || 0),
        discount: discountAmount || 0,
        total_amount: finalTotal || cartData.sub_total,
        payment_method: paymentMethod,
        start_date: selectedStartDate,
        item_id, meal_type, price, qty, days,
      };

      if (cartData.taxes?.length) {
        cartData.taxes.forEach((tax: any, i: number) => {
          if (i === 0) { orderData.tax_name = tax.name; orderData.tax_value = parseFloat(tax.amount); }
          else { orderData[`tax_name${i + 1}`] = tax.name; orderData[`tax_value${i + 1}`] = parseFloat(tax.amount); }
        });
      }

      const response = await placeOrder(orderData);
      await AsyncStorage.multiRemove(['cartData', 'cart_no', 'temp_checkout_data']);

      router.replace({ pathname: '/thanks' as any, params: { orderId: response?.data?.id, totalAmount: String(finalTotal) } });
    } catch (err) {
      console.error(err);
      setOrderError(true);
      Alert.alert('Order Failed', 'Please try again.');
    } finally {
      setPlacingOrder(false);
    }
  };

  /* ---------- UI ---------- */

  if (loading) return <Loader />;

  if (!cartData) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <StatusBar style="dark" />
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} style={styles.backBtn}>
            <MaterialIcons name="arrow-back" size={24} color="#333" />
          </Pressable>
          <Text style={styles.headerTitle}>Checkout</Text>
          <View style={{ width: 48 }} />
        </View>
        <View style={styles.centerState}>
          <MaterialIcons name="error" size={48} color="#ff4444" />
          <Text style={styles.stateText}>No cart data found</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <StatusBar style="dark" />

      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <MaterialIcons name="arrow-back" size={24} color="#333" />
        </Pressable>
        <Text style={styles.headerTitle}>Checkout</Text>
        <View style={{ width: 48 }} />
      </View>

      <CheckoutBody
        cartData={cartData}
        deliveryAddress={deliveryAddress}
        storeData={storeData}
        validateDeliveryArea={validateDeliveryArea}
        paymentMethod={paymentMethod}
        setPaymentMethod={setPaymentMethod}
        walletAmount={userData?.c_wallet || 0}
        keys={keys}
      />

      <View style={styles.bottomBar}>
        <TotalDisplay cartData={cartData} />
        <TouchableOpacity
          style={[styles.placeOrderBtn, (placingOrder || orderError) && styles.placeOrderBtnDisabled]}
          onPress={orderError ? () => { setOrderError(false); handlePlaceOrder(); } : handlePlaceOrder}
          disabled={placingOrder}
        >
          {placingOrder ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <>
              <Text style={styles.placeOrderText}>{orderError ? 'Try Again' : 'Place Order'}</Text>
              <MaterialIcons name="arrow-forward" size={20} color="#fff" />
            </>
          )}
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

/* Separate scroll body to avoid re-renders */
function CheckoutBody({ cartData, deliveryAddress, storeData, validateDeliveryArea, paymentMethod, setPaymentMethod, walletAmount, keys }: any) {
  const tempData = { subtotal: parseFloat(cartData?.total || 0), discountAmount: 0, finalTotal: parseFloat(cartData?.total || 0) + parseFloat(cartData?.d_charges || 0) + parseFloat(cartData?.tax_total || 0), appliedCoupon: null };

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <DeliveryAddressCard deliveryAddress={deliveryAddress} storeData={storeData} validateDeliveryArea={validateDeliveryArea} />
      <OrderSummary cartData={cartData} />
      <BillDetails
        subtotal={tempData.subtotal}
        deliveryFee={cartData.d_charges}
        taxes={cartData.taxes}
        appliedCoupon={tempData.appliedCoupon}
        discountAmount={tempData.discountAmount}
        totalAmount={tempData.finalTotal}
        currency={cartData.currency || ''}
      />
      <PaymentMethod
        paymentMethod={paymentMethod}
        setPaymentMethod={setPaymentMethod}
        walletAmount={walletAmount}
        currency={cartData.currency || ''}
        finalTotal={tempData.finalTotal}
        keys={keys}
      />
    </ScrollView>
  );
}

function TotalDisplay({ cartData }: any) {
  const [total, setTotal] = React.useState('0');
  const [currency, setCurrency] = React.useState('');
  React.useEffect(() => {
    AsyncStorage.getItem('temp_checkout_data').then(s => {
      if (!s) return;
      const d = JSON.parse(s);
      setTotal(String(d.finalTotal || 0));
      setCurrency(d.currency || cartData?.currency || '');
    });
  }, []);
  return (
    <View>
      <Text style={styles.totalLabel}>Total to Pay</Text>
      <Text style={styles.totalAmount}>{currency}{total}</Text>
    </View>
  );
}

/* ------------------------------------------------------------------ */
/* Wrapper that provides StripeProvider with the publishable key      */
/* ------------------------------------------------------------------ */
export default function CheckoutScreen() {
  const router = useRouter();
  const [stripeKey, setStripeKey] = useState<string | null>(null);

  useEffect(() => {
    AsyncStorage.getItem('user_id').then(async userId => {
      if (!userId) {
        router.replace('/login' as any);
        return;
      }
      try {
        const res = await getAccount(userId);
        setStripeKey(res.data?.keys?.stripe_key || '');
      } catch {
        setStripeKey('');
      }
    });
  }, []);

  if (stripeKey === null) return <Loader />;

  return (
    <StripeProvider publishableKey={stripeKey}>
      <CheckoutContent />
    </StripeProvider>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f7f6f8' },
  header: { flexDirection: 'row', alignItems: 'center', padding: 16, backgroundColor: '#fff' },
  backBtn: { width: 48, height: 48, justifyContent: 'center', alignItems: 'center' },
  headerTitle: { flex: 1, textAlign: 'center', fontSize: 18, fontWeight: '700' },
  content: { padding: 16, paddingBottom: 120 },
  centerState: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  stateText: { marginTop: 16, fontSize: 16, color: '#ff4444', textAlign: 'center' },
  bottomBar: { position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: '#fff', padding: 16, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderTopWidth: 1, borderTopColor: '#f0f0f0' },
  totalLabel: { fontSize: 12, color: '#666' },
  totalAmount: { fontSize: 20, fontWeight: '700' },
  placeOrderBtn: { backgroundColor: PRIMARY, paddingHorizontal: 20, height: 48, borderRadius: 12, flexDirection: 'row', alignItems: 'center', gap: 6 },
  placeOrderBtnDisabled: { backgroundColor: '#ccc' },
  placeOrderText: { color: '#fff', fontWeight: '700', marginRight: 6 },
});
