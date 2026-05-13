import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  TextInput, Alert, ActivityIndicator, Pressable,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { StripeProvider } from '@stripe/stripe-react-native';

import { getWallet, addWallet, getAccount } from '@/src/api/api';
import { Loader } from '@/components/service';
import { useStripePayment } from '@/hooks/useStripePayment';
import { useRazorpayPayment } from '@/hooks/useRazorpayPayment';
import COLORS from '@/constants/colors';

const PRIMARY = COLORS.primary;
const QUICK_AMOUNTS = [10, 20, 50, 100];

/* ------------------------------------------------------------------ */

function WalletContent() {
  const router = useRouter();
  const { payWithStripe } = useStripePayment();
  const { payWithRazorpay } = useRazorpayPayment();

  const [activeTab, setActiveTab] = useState<'recharge' | 'history'>('recharge');
  const [walletData, setWalletData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [amount, setAmount] = useState('20');
  const [paymentMethod, setPaymentMethod] = useState('card');
  const [adding, setAdding] = useState(false);
  const [userData, setUserData] = useState<any>(null);
  const [keys, setKeys] = useState<any>({});

  useEffect(() => {
    (async () => {
      try {
        const userId = await AsyncStorage.getItem('user_id');
        if (!userId) { router.replace('/login'); return; }

        const [walletRes, accountRes] = await Promise.all([
          getWallet(userId),
          getAccount(userId),
        ]);

        setWalletData(walletRes.data || walletRes);
        setUserData(accountRes.data?.user || {});
        setKeys(accountRes.data?.keys || {});
      } catch {
        Alert.alert('Error', 'Failed to load wallet data');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const handleAddMoney = async () => {
    const parsed = parseFloat(amount);
    if (!amount || isNaN(parsed) || parsed <= 0) {
      Alert.alert('Error', 'Please enter a valid amount');
      return;
    }
    setAdding(true);
    try {
      const userId = await AsyncStorage.getItem('user_id');
      if (!userId) { Alert.alert('Error', 'Please login to continue'); return; }

      let success = false;
      if (paymentMethod === 'card') {
        success = await payWithStripe({ amount: parsed, userId, wallet: false });
      } else if (paymentMethod === 'upi') {
        success = await payWithRazorpay({
          amount: parsed,
          user: {
            id: userId,
            name: userData?.name || '',
            email: userData?.email || '',
            phone: userData?.phone || '',
          },
          razorpayKey: keys.razorpay_key,
          wallet: false,
        });
      }

      if (success) {
        const res = await addWallet(userId, parsed);
        setWalletData(res.data || res);
        Alert.alert('Success', 'Money added to wallet successfully!');
        setAmount('20');
      }
    } catch {
      Alert.alert('Error', 'Failed to add money. Please try again.');
    } finally {
      setAdding(false);
    }
  };

  if (loading) return <Loader />;

  const balance = walletData?.wallet ?? '0';
  const currency = walletData?.currency || '';
  const transactions: any[] = walletData?.trans || [];

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <StatusBar style="dark" backgroundColor="#fff" />

      {/* Header */}
      <View style={styles.header}>
        <Pressable style={styles.backBtn} onPress={() => router.back()}>
          <MaterialIcons name="arrow-back" size={24} color="#333" />
        </Pressable>
        <Text style={styles.headerTitle}>My Wallet</Text>
        <View style={{ width: 48 }} />
      </View>

      {/* Body */}
      <View style={styles.body}>

      {/* Balance card */}
      <View style={styles.balanceCard}>
        <Text style={styles.balanceLabel}>Total Balance</Text>
        <Text style={styles.balanceAmount}>{currency}{balance}</Text>
        <View style={styles.secureBadge}>
          <MaterialIcons name="security" size={13} color="#fff" />
          <Text style={styles.secureText}>Secure Wallet</Text>
        </View>
      </View>

      {/* Tabs */}
      <View style={styles.tabsWrap}>
        <View style={styles.tabs}>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'recharge' && styles.activeTab]}
            onPress={() => setActiveTab('recharge')}
          >
            <MaterialIcons name="add-card" size={18} color={activeTab === 'recharge' ? '#fff' : '#777'} />
            <Text style={[styles.tabText, activeTab === 'recharge' && styles.activeTabText]}>Recharge</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'history' && styles.activeTab]}
            onPress={() => setActiveTab('history')}
          >
            <MaterialIcons name="history" size={18} color={activeTab === 'history' ? '#fff' : '#777'} />
            <Text style={[styles.tabText, activeTab === 'history' && styles.activeTabText]}>History</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Recharge tab */}
      {activeTab === 'recharge' && (
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <Text style={styles.sectionLabel}>Add Money to Wallet</Text>

          {/* Amount input */}
          <View style={styles.amountBox}>
            <Text style={styles.currencySymbol}>{currency || '₹'}</Text>
            <TextInput
              style={styles.amountInput}
              value={amount}
              onChangeText={setAmount}
              keyboardType="numeric"
              placeholder="0"
              placeholderTextColor="#ccc"
            />
            <TouchableOpacity onPress={() => setAmount('')} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
              <MaterialIcons name="close" size={20} color="#999" />
            </TouchableOpacity>
          </View>

          {/* Quick amounts */}
          <View style={styles.quickRow}>
            {QUICK_AMOUNTS.map(v => (
              <TouchableOpacity
                key={v}
                style={[styles.quickBtn, amount === String(v) && styles.quickBtnActive]}
                onPress={() => setAmount(String(v))}
              >
                <Text style={[styles.quickText, amount === String(v) && styles.quickTextActive]}>
                  {currency || '₹'}{v}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Payment methods */}
          <Text style={styles.sectionLabel2}>Select Payment Method</Text>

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
            <View style={styles.noPayment}>
              <MaterialIcons name="info" size={18} color="#888" />
              <Text style={styles.noPaymentText}>No payment method configured. Contact support.</Text>
            </View>
          )}

          <TouchableOpacity
            style={[styles.addBtn, adding && styles.addBtnDisabled]}
            onPress={handleAddMoney}
            disabled={adding}
          >
            {adding
              ? <ActivityIndicator color="#fff" />
              : <Text style={styles.addBtnText}>Add Money</Text>}
          </TouchableOpacity>
        </ScrollView>
      )}

      {/* History tab */}
      {activeTab === 'history' && (
        <ScrollView contentContainerStyle={styles.content}>
          {transactions.length > 0 ? (
            transactions.map((item: any, i: number) => (
              <TransactionRow
                key={i}
                title={item.notes}
                date={item.date}
                amount={(item.type === 'Credit' ? '+' : '-') + currency + item.amount}
                isCredit={item.type === 'Credit'}
              />
            ))
          ) : (
            <View style={styles.emptyState}>
              <MaterialIcons name="receipt-long" size={52} color="#ddd" />
              <Text style={styles.emptyText}>No transactions yet</Text>
            </View>
          )}
        </ScrollView>
      )}
      </View>{/* /body */}
    </SafeAreaView>
  );
}

/* ------------------------------------------------------------------ */
/* Sub-components                                                      */
/* ------------------------------------------------------------------ */

function PaymentOption({ value, title, subtitle, selected, onSelect }: {
  value: string; title: string; subtitle: string; selected: string; onSelect: (v: string) => void;
}) {
  return (
    <TouchableOpacity style={styles.payRow} onPress={() => onSelect(value)}>
      <MaterialIcons name="payments" size={22} color="#555" />
      <View style={{ flex: 1, marginLeft: 12 }}>
        <Text style={styles.payTitle}>{title}</Text>
        <Text style={styles.paySub}>{subtitle}</Text>
      </View>
      <View style={[styles.radio, selected === value && styles.radioActive]} />
    </TouchableOpacity>
  );
}

function TransactionRow({ title, date, amount, isCredit }: {
  title: string; date: string; amount: string; isCredit: boolean;
}) {
  return (
    <View style={styles.txRow}>
      <View style={[styles.txIcon, isCredit ? styles.txIconGreen : styles.txIconRed]}>
        <MaterialIcons
          name={isCredit ? 'add' : 'restaurant'}
          size={18}
          color={isCredit ? '#16A34A' : '#DC2626'}
        />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.txTitle}>{title || (isCredit ? 'Wallet Top-up' : 'Order Payment')}</Text>
        <Text style={styles.txDate}>{date}</Text>
      </View>
      <Text style={[styles.txAmount, isCredit && styles.txAmountGreen]}>{amount}</Text>
    </View>
  );
}

/* ------------------------------------------------------------------ */
/* Outer wrapper — provides StripeProvider                            */
/* ------------------------------------------------------------------ */
export default function WalletScreen() {
  const [stripeKey, setStripeKey] = useState<string | null>(null);

  useEffect(() => {
    AsyncStorage.getItem('user_id').then(async userId => {
      if (!userId) { setStripeKey(''); return; }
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
      <WalletContent />
    </StripeProvider>
  );
}

/* ------------------------------------------------------------------ */
/* Styles                                                              */
/* ------------------------------------------------------------------ */
const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#fff' },
  body: { flex: 1, backgroundColor: COLORS.secondary },

  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, paddingVertical: 12, backgroundColor: '#fff' },
  backBtn: { width: 48, height: 48, justifyContent: 'center', alignItems: 'center' },
  headerTitle: { flex: 1, textAlign: 'center', fontSize: 18, fontWeight: '700', color: '#130e1b' },

  balanceCard: { margin: 16, borderRadius: 20, padding: 24, backgroundColor: PRIMARY, alignItems: 'center' },
  balanceLabel: { color: 'rgba(255,255,255,0.8)', fontSize: 14 },
  balanceAmount: { fontSize: 32, fontWeight: '800', color: '#fff', marginVertical: 6 },
  secureBadge: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(255,255,255,0.15)', paddingHorizontal: 12, paddingVertical: 4, borderRadius: 20, marginTop: 4 },
  secureText: { color: '#fff', fontSize: 12 },

  tabsWrap: { paddingHorizontal: 16, marginBottom: 4 },
  tabs: { flexDirection: 'row', backgroundColor: '#fff', borderRadius: 14, padding: 4 },
  tab: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 10, borderRadius: 10, gap: 6 },
  activeTab: { backgroundColor: PRIMARY },
  tabText: { fontWeight: '600', color: '#777' },
  activeTabText: { color: '#fff', fontWeight: '700' },

  content: { padding: 16, paddingBottom: 40 },

  sectionLabel: { fontSize: 15, fontWeight: '700', color: '#130e1b', marginBottom: 12 },
  sectionLabel2: { fontSize: 16, fontWeight: '700', color: '#130e1b', marginBottom: 12, marginTop: 20 },

  amountBox: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderRadius: 16, paddingHorizontal: 16, height: 64, marginBottom: 16 },
  currencySymbol: { fontSize: 22, fontWeight: '800', color: '#130e1b' },
  amountInput: { flex: 1, fontSize: 22, fontWeight: '800', marginLeft: 8, color: '#130e1b' },

  quickRow: { flexDirection: 'row', gap: 10, marginBottom: 4 },
  quickBtn: { flex: 1, borderWidth: 1.5, borderColor: '#e0e0e0', borderRadius: 12, paddingVertical: 8, alignItems: 'center', backgroundColor: '#fff' },
  quickBtnActive: { backgroundColor: PRIMARY, borderColor: PRIMARY },
  quickText: { fontWeight: '700', color: '#333' },
  quickTextActive: { color: '#fff', fontWeight: '700' },

  payRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', padding: 14, borderRadius: 12, marginBottom: 10 },
  payTitle: { fontWeight: '600', color: '#130e1b' },
  paySub: { fontSize: 12, color: '#666', marginTop: 2 },
  radio: { width: 18, height: 18, borderRadius: 9, borderWidth: 2, borderColor: '#ccc' },
  radioActive: { borderColor: PRIMARY, backgroundColor: PRIMARY },

  noPayment: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#f5f5f5', padding: 12, borderRadius: 10, gap: 8, marginBottom: 10 },
  noPaymentText: { flex: 1, fontSize: 13, color: '#666' },

  addBtn: { marginTop: 20, backgroundColor: PRIMARY, paddingVertical: 16, borderRadius: 14, alignItems: 'center' },
  addBtnDisabled: { opacity: 0.6 },
  addBtnText: { color: '#fff', fontSize: 16, fontWeight: '700' },

  txRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: '#f0f0f0', gap: 12 },
  txIcon: { width: 40, height: 40, borderRadius: 20, justifyContent: 'center', alignItems: 'center' },
  txIconGreen: { backgroundColor: '#DCFCE7' },
  txIconRed: { backgroundColor: '#FEE2E2' },
  txTitle: { fontSize: 14, fontWeight: '600', color: '#130e1b' },
  txDate: { fontSize: 12, color: '#888', marginTop: 2 },
  txAmount: { fontSize: 15, fontWeight: '700', color: '#333' },
  txAmountGreen: { color: '#16A34A' },

  emptyState: { alignItems: 'center', paddingVertical: 60, gap: 12 },
  emptyText: { fontSize: 15, color: '#aaa', fontWeight: '500' },
});
