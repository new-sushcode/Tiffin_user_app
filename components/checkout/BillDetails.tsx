import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

function BillRow({ label, value, bold, discount }: { label: string; value: string; bold?: boolean; discount?: boolean }) {
  return (
    <View style={styles.row}>
      <Text style={[styles.label, discount && styles.green, bold && styles.bold]}>{label}</Text>
      <Text style={[styles.value, discount && styles.green, bold && styles.bold]}>{value}</Text>
    </View>
  );
}

interface Props {
  subtotal: number;
  deliveryFee: string | number;
  taxes?: { name: string; amount: string | number }[];
  appliedCoupon?: any;
  discountAmount?: number;
  totalAmount: number;
  currency: string;
}

export default function BillDetails({ subtotal, deliveryFee, taxes, appliedCoupon, discountAmount, totalAmount, currency }: Props) {
  return (
    <View style={styles.card}>
      <BillRow label="Subtotal" value={`${currency}${subtotal || 0}`} />

      {appliedCoupon && (discountAmount || 0) > 0 && (
        <BillRow label={`Discount (${appliedCoupon.code})`} value={`-${currency}${discountAmount}`} discount />
      )}

      {taxes?.map((tax, i) => (
        <BillRow key={i} label={tax.name} value={`${currency}${tax.amount}`} />
      ))}

      {parseFloat(String(deliveryFee)) > 0 && (
        <BillRow label="Delivery Fee" value={`${currency}${deliveryFee}`} />
      )}

      <View style={styles.divider} />
      <BillRow label="Total to Pay" value={`${currency}${totalAmount}`} bold />
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: '#fff', borderRadius: 12, marginBottom: 16, padding: 12 },
  row: { flexDirection: 'row', justifyContent: 'space-between', marginVertical: 4 },
  label: { color: '#666' },
  value: { color: '#666' },
  bold: { fontWeight: '700', color: '#000' },
  green: { color: 'green' },
  divider: { height: 1, backgroundColor: '#eee', marginVertical: 8 },
});
