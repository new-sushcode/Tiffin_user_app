import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Modal, FlatList, Alert } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import COLORS from '@/constants/colors';

const PRIMARY = COLORS.primary;

interface Coupon {
  id: string;
  code: string;
  description: string;
  type: 'fixed' | 'percentage';
  discount: number;
  minAmount: number;
}

interface Props {
  cartData: any;
  appliedCoupon: Coupon | null;
  setAppliedCoupon: (c: Coupon | null) => void;
  couponCode: string;
  setCouponCode: (s: string) => void;
  getDiscountAmount: (coupon: Coupon) => number;
}

export default function DiscountCoupon({ cartData, appliedCoupon, setAppliedCoupon, couponCode, setCouponCode, getDiscountAmount }: Props) {
  const [couponModalVisible, setCouponModalVisible] = useState(false);
  const [availableCoupons, setAvailableCoupons] = useState<Coupon[]>([]);

  useEffect(() => {
    if (!cartData?.offers) { setAvailableCoupons([]); return; }
    const formatted: Coupon[] = cartData.offers.map((offer: any) => ({
      id: offer.id,
      code: offer.code,
      description: offer.desc,
      type: offer.type === 1 ? 'fixed' : 'percentage',
      discount: offer.value,
      minAmount: 0,
    }));
    setAvailableCoupons(formatted);
  }, [cartData]);

  const applyCoupon = (coupon: Coupon) => {
    setAppliedCoupon(coupon);
    setCouponCode(coupon.code);
    setCouponModalVisible(false);
  };

  const removeCoupon = () => { setAppliedCoupon(null); setCouponCode(''); };

  const applyCouponByCode = () => {
    if (!couponCode.trim()) { Alert.alert('', 'Please enter a coupon code'); return; }
    const coupon = availableCoupons.find(c => c.code.toUpperCase() === couponCode.toUpperCase());
    if (!coupon) { Alert.alert('', 'Invalid coupon code'); return; }
    applyCoupon(coupon);
  };

  return (
    <View style={styles.couponSection}>
      <View style={styles.couponHeader}>
        <Text style={styles.sectionTitle}>Discount Coupon</Text>
        {!appliedCoupon && (
          <TouchableOpacity onPress={() => setCouponModalVisible(true)}>
            <Text style={styles.browseCouponsLink}>Browse coupons</Text>
          </TouchableOpacity>
        )}
      </View>

      {appliedCoupon ? (
        <View style={styles.appliedCouponContainer}>
          <View style={styles.appliedCouponInfo}>
            <MaterialIcons name="local-offer" size={20} color="#4CAF50" />
            <View style={styles.appliedCouponText}>
              <Text style={styles.appliedCouponCode}>{appliedCoupon.code}</Text>
              <Text style={styles.appliedCouponDesc}>{appliedCoupon.description}</Text>
            </View>
            <Text style={styles.appliedCouponDiscount}>-₹{getDiscountAmount(appliedCoupon)}</Text>
          </View>
          <TouchableOpacity onPress={removeCoupon} style={styles.removeCouponBtn}>
            <MaterialIcons name="close" size={18} color="#ff4444" />
          </TouchableOpacity>
        </View>
      ) : (
        <View style={styles.couponInputRow}>
          <TextInput
            style={styles.couponInput}
            placeholder="Enter coupon code"
            value={couponCode}
            onChangeText={setCouponCode}
            autoCapitalize="characters"
          />
          <TouchableOpacity style={styles.applyCouponBtn} onPress={applyCouponByCode}>
            <Text style={styles.applyCouponBtnText}>Apply</Text>
          </TouchableOpacity>
        </View>
      )}

      <Modal animationType="slide" transparent visible={couponModalVisible} onRequestClose={() => setCouponModalVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Available Coupons</Text>
              <TouchableOpacity onPress={() => setCouponModalVisible(false)} style={styles.modalCloseBtn}>
                <MaterialIcons name="close" size={24} color="#666" />
              </TouchableOpacity>
            </View>
            <FlatList
              data={availableCoupons}
              keyExtractor={item => item.id.toString()}
              showsVerticalScrollIndicator={false}
              renderItem={({ item }) => (
                <TouchableOpacity style={styles.couponCard} onPress={() => applyCoupon(item)}>
                  <View style={styles.couponCardHeader}>
                    <View style={styles.couponCodeContainer}>
                      <MaterialIcons name="local-offer" size={20} color={PRIMARY} />
                      <Text style={styles.couponCodeText}>{item.code}</Text>
                    </View>
                    <Text style={styles.couponDiscountText}>
                      {item.type === 'percentage' ? `${item.discount}% OFF` : `₹${item.discount} OFF`}
                    </Text>
                  </View>
                  <Text style={styles.couponDescText}>{item.description}</Text>
                  <Text style={styles.couponMinAmountText}>Minimum order: ₹{item.minAmount}</Text>
                </TouchableOpacity>
              )}
            />
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  couponSection: { backgroundColor: '#fff', marginHorizontal: 2, marginVertical: 8, padding: 16, borderRadius: 12, elevation: 2, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.1, shadowRadius: 2 },
  couponHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  sectionTitle: { fontSize: 16, fontWeight: '700' },
  browseCouponsLink: { color: PRIMARY, fontSize: 14, fontWeight: '500' },
  appliedCouponContainer: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#E8F5E8', padding: 12, borderRadius: 8, borderLeftWidth: 4, borderLeftColor: '#4CAF50' },
  appliedCouponInfo: { flex: 1, flexDirection: 'row', alignItems: 'center' },
  appliedCouponText: { flex: 1, marginLeft: 8 },
  appliedCouponCode: { fontSize: 14, fontWeight: 'bold', color: '#2E7D32' },
  appliedCouponDesc: { fontSize: 12, color: '#666', marginTop: 2 },
  appliedCouponDiscount: { fontSize: 14, fontWeight: 'bold', color: '#2E7D32', marginRight: 8 },
  removeCouponBtn: { padding: 4 },
  couponInputRow: { flexDirection: 'row', gap: 8 },
  couponInput: { flex: 1, borderWidth: 1, borderColor: '#ddd', borderRadius: 8, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14 },
  applyCouponBtn: { backgroundColor: PRIMARY, paddingHorizontal: 16, paddingVertical: 10, borderRadius: 8, justifyContent: 'center' },
  applyCouponBtnText: { color: '#fff', fontWeight: '600', fontSize: 14 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalContainer: { backgroundColor: '#fff', borderTopLeftRadius: 20, borderTopRightRadius: 20, maxHeight: '80%', paddingBottom: 20 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16, borderBottomWidth: 1, borderBottomColor: '#f0f0f0' },
  modalTitle: { fontSize: 18, fontWeight: 'bold', color: '#333' },
  modalCloseBtn: { padding: 4 },
  couponCard: { margin: 16, marginTop: 8, marginBottom: 8, padding: 16, backgroundColor: '#f9f9f9', borderRadius: 12, borderLeftWidth: 4, borderLeftColor: PRIMARY },
  couponCardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  couponCodeContainer: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  couponCodeText: { fontSize: 16, fontWeight: 'bold', color: PRIMARY },
  couponDiscountText: { fontSize: 14, fontWeight: 'bold', color: '#4CAF50', backgroundColor: '#E8F5E8', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 4 },
  couponDescText: { fontSize: 14, color: '#666', marginBottom: 4 },
  couponMinAmountText: { fontSize: 12, color: '#999' },
});
