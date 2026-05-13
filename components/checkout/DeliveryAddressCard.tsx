import React, { useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import COLORS from '@/constants/colors';

interface Address {
  id?: string;
  address_id?: string;
  type?: string;
  house_no?: string;
  address: string;
  landmark?: string;
  lat?: number;
  lng?: number;
}

interface Props {
  deliveryAddress: Address | null;
  storeData: any;
  validateDeliveryArea: (address: Address, store: any) => void;
}

export default function DeliveryAddressCard({ deliveryAddress, storeData, validateDeliveryArea }: Props) {
  const router = useRouter();

  useEffect(() => {
    if (deliveryAddress && storeData) {
      validateDeliveryArea(deliveryAddress, storeData);
    }
  }, [deliveryAddress, storeData]);

  return (
    <>
      <Text style={styles.sectionTitle}>Delivery Address</Text>

      {deliveryAddress ? (
        <View style={styles.addressCard}>
          <View style={styles.addressIcon}>
            <MaterialIcons name="home" size={22} color={COLORS.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.addressTitle}>{deliveryAddress.type || 'Home'}</Text>
            <Text style={styles.addressText}>
              {deliveryAddress.house_no ? `${deliveryAddress.house_no}, ` : ''}
              {deliveryAddress.address}
              {deliveryAddress.landmark ? `, ${deliveryAddress.landmark}` : ''}
            </Text>
          </View>
          <TouchableOpacity onPress={() => router.push('/address' as any)}>
            <Text style={styles.changeBtn}>Change</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <TouchableOpacity style={styles.addAddressBtn} onPress={() => router.push('/address' as any)}>
          <MaterialIcons name="add" size={20} color={COLORS.primary} />
          <Text style={styles.addAddressText}>Add Delivery Address</Text>
        </TouchableOpacity>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  sectionTitle: { fontSize: 18, fontWeight: '700', marginBottom: 12, marginTop: 20 },
  addressCard: { flexDirection: 'row', padding: 14, backgroundColor: '#fff', borderRadius: 12, alignItems: 'center' },
  addressIcon: { width: 42, height: 42, borderRadius: 21, backgroundColor: '#ece8f3', justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  addressTitle: { fontWeight: '700' },
  addressText: { fontSize: 13, color: '#666' },
  changeBtn: { color: COLORS.primary, fontWeight: '600' },
  addAddressBtn: { marginTop: 10, borderStyle: 'dashed', borderWidth: 1, borderColor: '#c9b8e6', borderRadius: 12, padding: 14, flexDirection: 'row', justifyContent: 'center', alignItems: 'center' },
  addAddressText: { color: COLORS.primary, fontWeight: '600', marginLeft: 6 },
});
