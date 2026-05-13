import { MaterialIcons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Linking,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

import COLORS from '@/constants/colors';
import { signup } from '@/src/api/api';
import { OneSignal } from 'react-native-onesignal';

const PRIMARY = COLORS.primary;
const BG = COLORS.secondary;

interface Country {
  code: string;
  name: string;
}

const FALLBACK_COUNTRIES: Country[] = [
  { code: '+1', name: 'United States' },
  { code: '+91', name: 'India' },
];

const countryCodes = [
  { code: '+1', name: 'US', country: 'United States' },
  { code: '+91', name: 'IN', country: 'India' },
];

export default function Signup() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [selectedCountry, setSelectedCountry] = useState<Country>(FALLBACK_COUNTRIES[0]);
  const [showCountryPicker, setShowCountryPicker] = useState(false);
  const [countries, setCountries] = useState<Country[]>(FALLBACK_COUNTRIES);
  const [termLink, setTermLink] = useState('');
  const [privacyLink, setPrivacyLink] = useState('');
  const [password, setPassword] = useState('');
  const [referralCode, setReferralCode] = useState('');
  const [agree, setAgree] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string | null>>({});
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    AsyncStorage.multiGet(['@countries', '@term_link', '@privacy_link']).then(pairs => {
      const stored = Object.fromEntries(pairs.map(([k, v]) => [k, v]));

      if (stored['@term_link']) setTermLink(stored['@term_link']);
      if (stored['@privacy_link']) setPrivacyLink(stored['@privacy_link']);

      if (stored['@countries']) {
        try {
          const raw: { name: string; code: string | number }[] = JSON.parse(stored['@countries']);
          const mapped: Country[] = raw
            .filter(c => c.name && c.code != null)
            .map(c => {
              const dial = String(c.code).trim();
              return {
                code: dial.startsWith('+') ? dial : `+${dial}`,
                name: c.name,
              };
            });
          if (mapped.length) {
            setCountries(mapped);
            setSelectedCountry(mapped[0]);
          }
        } catch {}
      }
    });
  }, []);

  const validateForm = () => {
    const newErrors: Record<string, string> = {};
    if (!name.trim()) newErrors.name = 'Full name is required';
    if (!email.trim()) newErrors.email = 'Email is required';
    else if (!/\S+@\S+\.\S+/.test(email)) newErrors.email = 'Please enter a valid email';
    if (!phone.trim()) newErrors.phone = 'Phone number is required';
    else if (!/^\d{10,15}$/.test(phone.replace(/\s/g, ''))) newErrors.phone = 'Please enter a valid phone number';
    if (!password.trim()) newErrors.password = 'Password is required';
    else if (password.length < 6) newErrors.password = 'Password must be at least 6 characters';
    if (!agree) newErrors.terms = 'You must agree to terms and conditions';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSignup = async () => {
    if (!validateForm()) return;
    setLoading(true);
    try {
      const signupData: any = {
        name: name.trim(),
        email: email.trim().toLowerCase(),
        phone: phone.trim(),
        country: selectedCountry.code,
        password,
        ...(referralCode.trim() && { rcode: referralCode.trim() }),
      };

      const response = await signup(signupData);
      const data = response.data || response;

      if (data.msg === 'done') {
        if (data.codeSent && data.codeSent == 1) {

          OneSignal.login(`user_${data.user.id}`);
          
          OneSignal.User.addTag('user_id', String(data.user.id));

          await AsyncStorage.multiSet([
            ['user_token', data.token],
            ['user_id', data.user.id.toString()],
            ['user_name', data.user.name],
            ['user_email', data.user.email],
            ['user_phone', data.user.phone],
            ['user_rcode', data.user.rcode || ''],
          ]);
          router.replace('/(tabs)');
        } else if (data.codeSent && data.codeSent !== 0 && data.codeSent !== '0') {

          OneSignal.login(`user_${data.user_id}`);
          
          OneSignal.User.addTag('user_id', String(data.user_id));

          router.push({
            pathname: '/otp' as any,
            params: {
              userId: data.user_id,
              codeSent: data.codeSent,
              phone: `${selectedCountry.code} ${phone}`,
              email,
            },
          });
        } else {
          Alert.alert('Success', 'Account created successfully! You can now login.', [
            { text: 'OK', onPress: () => router.replace('/login' as any) },
          ]);
        }
      } else if (data.msg === 'error') {
        Alert.alert('Error', data.error || 'Signup failed. Please try again.');
      } else {
        Alert.alert('Error', 'Unexpected response. Please try again.');
      }
    } catch {
      Alert.alert('Error', 'Network error. Please check your connection and try again.');
    } finally {
      setLoading(false);
    }
  };

  const openLink = (url: string, fallback: string) => {
    const target = url || fallback;
    if (target) Linking.openURL(target).catch(() => {});
  };

  return (
    <View style={styles.container}>
      <StatusBar style="dark" />

      <View style={styles.topBar}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <MaterialIcons name="arrow-back" size={24} color="#374151" />
        </TouchableOpacity>
        <Text style={styles.topTitle}>Sign Up</Text>
        <View style={{ width: 48 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.heading}>Create your account</Text>
        <Text style={styles.subHeading}>Join Tiffinly for delicious meals delivered daily.</Text>

        {/* Full Name */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Full Name</Text>
          <TextInput
            placeholder="John Doe"
            placeholderTextColor="#9ca3af"
            style={[styles.input, errors.name && styles.inputError]}
            value={name}
            onChangeText={text => { setName(text); if (errors.name) setErrors(p => ({ ...p, name: null })); }}
          />
          {errors.name && <Text style={styles.errorText}>{errors.name}</Text>}
        </View>

        {/* Email */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Email</Text>
          <TextInput
            placeholder="john@example.com"
            placeholderTextColor="#9ca3af"
            style={[styles.input, errors.email && styles.inputError]}
            value={email}
            onChangeText={text => { setEmail(text); if (errors.email) setErrors(p => ({ ...p, email: null })); }}
            keyboardType="email-address"
            autoCapitalize="none"
          />
          {errors.email && <Text style={styles.errorText}>{errors.email}</Text>}
        </View>

        {/* Phone */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Phone Number</Text>
          <View style={styles.phoneInputContainer}>
            <TouchableOpacity style={styles.dialPicker} onPress={() => setShowCountryPicker(true)}>
              <Text style={styles.dialText}>{selectedCountry.code}</Text>
              <MaterialIcons name="keyboard-arrow-down" size={18} color="#9ca3af" />
            </TouchableOpacity>
            <TextInput
              placeholder="1234567890"
              placeholderTextColor="#9ca3af"
              style={[styles.phoneInput, errors.phone && styles.inputError]}
              value={phone}
              onChangeText={text => { setPhone(text); if (errors.phone) setErrors(p => ({ ...p, phone: null })); }}
              keyboardType="phone-pad"
            />
          </View>
          {errors.phone && <Text style={styles.errorText}>{errors.phone}</Text>}
        </View>

        {/* Password */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Password</Text>
          <View style={styles.passwordContainer}>
            <TextInput
              placeholder="••••••••"
              placeholderTextColor="#9ca3af"
              style={[styles.passwordInput, errors.password && styles.inputError]}
              value={password}
              onChangeText={text => { setPassword(text); if (errors.password) setErrors(p => ({ ...p, password: null })); }}
              secureTextEntry={!showPassword}
            />
            <TouchableOpacity style={styles.eyeIcon} onPress={() => setShowPassword(!showPassword)}>
              <MaterialIcons name={showPassword ? 'visibility' : 'visibility-off'} size={20} color="#9ca3af" />
            </TouchableOpacity>
          </View>
          {errors.password && <Text style={styles.errorText}>{errors.password}</Text>}
        </View>

        {/* Referral */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Referral Code (Optional)</Text>
          <TextInput
            placeholder="Enter referral code"
            placeholderTextColor="#9ca3af"
            style={styles.input}
            value={referralCode}
            onChangeText={setReferralCode}
          />
        </View>

        {/* Terms */}
        <TouchableOpacity
          style={styles.termsRow}
          onPress={() => { setAgree(!agree); if (errors.terms) setErrors(p => ({ ...p, terms: null })); }}
          activeOpacity={0.8}
        >
          <View style={[styles.checkbox, agree && styles.checkboxActive]}>
            {agree && <Text style={styles.check}>✓</Text>}
          </View>
          <Text style={styles.termsText}>
            I agree to the{' '}
            <Text
              style={styles.link}
              onPress={() => openLink(termLink, 'https://www.tiffinly.com/terms')}
            >
              Terms &amp; Conditions
            </Text>
            {' '}and{' '}
            <Text
              style={styles.link}
              onPress={() => openLink(privacyLink, 'https://www.tiffinly.com/privacy')}
            >
              Privacy Policy
            </Text>.
          </Text>
        </TouchableOpacity>
        {errors.terms && <Text style={styles.errorText}>{errors.terms}</Text>}

        <TouchableOpacity
          style={[styles.signupBtn, loading && styles.signupBtnDisabled]}
          onPress={handleSignup}
          disabled={loading}
        >
          {loading ? <ActivityIndicator size="small" color="#fff" /> : <Text style={styles.signupText}>Sign Up</Text>}
        </TouchableOpacity>

        <Text style={styles.footer}>
          Already have an account?
          <Text style={styles.link} onPress={() => router.replace('/login' as any)}> Log In</Text>
        </Text>

        <View style={{ height: 40 }} />
      </ScrollView>

      {/* Country picker modal */}
      <Modal
        visible={showCountryPicker}
        transparent
        animationType="slide"
        onRequestClose={() => setShowCountryPicker(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select Country ({countries.length})</Text>
              <TouchableOpacity onPress={() => setShowCountryPicker(false)}>
                <MaterialIcons name="close" size={24} color="#374151" />
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.countryList}>
              {countries.map((item, idx) => (
                <TouchableOpacity
                  key={`${item.code}-${idx}`}
                  style={[styles.countryItem, selectedCountry.code === item.code && selectedCountry.name === item.name && styles.countryItemActive]}
                  onPress={() => { setSelectedCountry(item); setShowCountryPicker(false); }}
                >
                  <Text style={styles.countryName}>{item.name}</Text>
                  <Text style={styles.countryDial}>{item.code}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: BG },
  topBar: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingTop: 22, paddingBottom: 8, backgroundColor: BG },
  backBtn: { width: 48, height: 48, justifyContent: 'center', alignItems: 'center', borderRadius: 24 },
  topTitle: { flex: 1, textAlign: 'center', fontSize: 18, fontWeight: '700', color: '#111827' },
  content: { paddingHorizontal: 16, paddingTop: 12 },
  heading: { fontSize: 32, fontWeight: '800', color: '#111827', marginBottom: 6 },
  subHeading: { fontSize: 16, color: '#6b7280', marginBottom: 28 },
  inputGroup: { marginBottom: 16 },
  label: { fontSize: 14, fontWeight: '600', color: '#1f2937', marginBottom: 6 },
  input: { height: 46, backgroundColor: '#fff', borderRadius: 14, paddingHorizontal: 16, fontSize: 16, color: '#111827', borderWidth: 1, borderColor: '#e5e7eb' },
  phoneInputContainer: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dialPicker: { height: 46, backgroundColor: '#fff', borderRadius: 14, paddingHorizontal: 12, borderWidth: 1, borderColor: '#e5e7eb', flexDirection: 'row', alignItems: 'center', gap: 4 },
  dialText: { fontSize: 15, color: '#111827', fontWeight: '600' },
  phoneInput: { flex: 1, height: 46, backgroundColor: '#fff', borderRadius: 14, paddingHorizontal: 16, fontSize: 16, color: '#111827', borderWidth: 1, borderColor: '#e5e7eb' },
  passwordContainer: { position: 'relative' },
  passwordInput: { height: 46, backgroundColor: '#fff', borderRadius: 14, paddingHorizontal: 16, paddingRight: 50, fontSize: 16, color: '#111827', borderWidth: 1, borderColor: '#e5e7eb' },
  eyeIcon: { position: 'absolute', right: 16, top: 13, padding: 5 },
  termsRow: { flexDirection: 'row', alignItems: 'flex-start', marginVertical: 14 },
  checkbox: { width: 22, height: 22, borderRadius: 6, borderWidth: 1.5, borderColor: '#c7c7c7', marginRight: 12, justifyContent: 'center', alignItems: 'center' },
  checkboxActive: { backgroundColor: PRIMARY, borderColor: PRIMARY },
  check: { color: '#fff', fontSize: 14, fontWeight: '700' },
  termsText: { flex: 1, fontSize: 13, color: '#6b7280', lineHeight: 18 },
  link: { color: PRIMARY, fontWeight: '600' },
  signupBtn: { height: 48, backgroundColor: PRIMARY, borderRadius: 16, justifyContent: 'center', alignItems: 'center', marginTop: 10, elevation: 4 },
  signupBtnDisabled: { backgroundColor: '#9ca3af' },
  signupText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  inputError: { borderColor: '#ef4444', borderWidth: 1.5 },
  errorText: { color: '#ef4444', fontSize: 12, marginTop: 4, marginLeft: 4 },
  footer: { textAlign: 'center', marginTop: 28, fontSize: 15, color: '#6b7280' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: '#fff', borderTopLeftRadius: 20, borderTopRightRadius: 20, maxHeight: '75%' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 20, borderBottomWidth: 1, borderBottomColor: '#e5e7eb' },
  modalTitle: { fontSize: 18, fontWeight: '600', color: '#111827' },
  countryList: { paddingBottom: 20 },
  countryItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: '#f3f4f6' },
  countryItemActive: { backgroundColor: PRIMARY + '12' },
  countryName: { fontSize: 16, color: '#111827', flex: 1 },
  countryDial: { fontSize: 15, color: PRIMARY, fontWeight: '700' },
});
