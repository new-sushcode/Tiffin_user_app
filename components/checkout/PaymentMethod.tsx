import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import COLORS from '@/constants/colors';

interface PaymentOptionProps {
  value: string;
  title: string;
  subtitle: string;
  selected: string;
  onSelect: (v: string) => void;
}

function PaymentOption({ value, title, subtitle, selected, onSelect }: PaymentOptionProps) {
  return (
    <TouchableOpacity style={styles.paymentRow} onPress={() => onSelect(value)}>
      <MaterialIcons name="payments" size={22} color="#555" />
      <View style={{ flex: 1, marginLeft: 12 }}>
        <Text style={styles.paymentTitle}>{title}</Text>
        <Text style={styles.paymentSub}>{subtitle}</Text>
      </View>
      <View style={[styles.radio, selected === value && styles.radioActive]} />
    </TouchableOpacity>
  );
}

interface Props {
  paymentMethod: string;
  setPaymentMethod: (v: string) => void;
  walletAmount: number;
  currency: string;
  finalTotal: number;
  keys: any;
}

export default function PaymentMethod({ paymentMethod, setPaymentMethod, walletAmount, currency, finalTotal, keys }: Props) {
  const wallet = walletAmount || 0;
  const needsTopUp = wallet < finalTotal;
  const topUpAmount = Math.max(0, finalTotal - wallet);

  return (
    <>
      <Text style={styles.sectionTitle}>Payment Method</Text>

      {/* Wallet balance row (always shown) */}
      <View style={styles.paymentRow}>
        <MaterialIcons name="account-balance-wallet" size={22} color={COLORS.primary} />
        <View style={{ flex: 1, marginLeft: 12 }}>
          <Text style={styles.walletTitle}>Wallet Balance</Text>
          <Text style={styles.paymentSub}>Balance: {currency}{wallet}</Text>
        </View>
      </View>

      {needsTopUp ? (
        <>
          <Text style={styles.paymentNote}>
            You need {currency}{topUpAmount.toFixed(2)} more. Select a payment method to top up your wallet:
          </Text>

          {keys?.stripe_key ? (
            <PaymentOption
              value="card"
              title="Credit / Debit Card"
              subtitle="Visa, MasterCard, RuPay"
              selected={paymentMethod}
              onSelect={setPaymentMethod}
            />
          ) : null}

          {keys?.razorpay_key ? (
            <PaymentOption
              value="upi"
              title="UPI"
              subtitle="Google Pay, PhonePe, Paytm"
              selected={paymentMethod}
              onSelect={setPaymentMethod}
            />
          ) : null}

          {!keys?.stripe_key && !keys?.razorpay_key && (
            <View style={styles.noPaymentBox}>
              <MaterialIcons name="info" size={20} color="#888" />
              <Text style={styles.noPaymentText}>No payment gateway configured. Please contact support.</Text>
            </View>
          )}
        </>
      ) : (
        <View style={styles.successBadge}>
          <MaterialIcons name="check-circle" size={20} color="#4caf50" />
          <Text style={styles.successText}>Your order will be placed using wallet balance</Text>
        </View>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  sectionTitle: { fontSize: 18, fontWeight: '700', marginBottom: 12, marginTop: 20 },
  paymentRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', padding: 14, borderRadius: 12, marginBottom: 10 },
  paymentTitle: { fontWeight: '600' },
  walletTitle: { color: COLORS.primary, fontWeight: '600' },
  paymentSub: { fontSize: 12, color: '#666' },
  paymentNote: { fontSize: 14, marginBottom: 12, fontWeight: '600', marginTop: 10 },
  radio: { width: 18, height: 18, borderRadius: 9, borderWidth: 2, borderColor: '#ccc' },
  radioActive: { borderColor: COLORS.primary, backgroundColor: COLORS.primary },
  successBadge: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#e8f5e9', padding: 12, borderRadius: 8, marginTop: 10, gap: 8 },
  successText: { flex: 1, fontSize: 14, color: '#2e7d32', fontWeight: '500' },
  noPaymentBox: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#f5f5f5', padding: 12, borderRadius: 8, gap: 8 },
  noPaymentText: { flex: 1, fontSize: 13, color: '#666' },
});
