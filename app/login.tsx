import { MaterialIcons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

import COLORS from '@/constants/colors';
import { login } from '@/src/api/api';
import { OneSignal } from 'react-native-onesignal';

const PRIMARY = COLORS.primary;

export default function Login() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string | null>>({});
  const [showPassword, setShowPassword] = useState(false);

  const validateForm = () => {
    const newErrors: Record<string, string> = {};
    if (!email.trim()) newErrors.email = 'Email is required';
    else if (!/\S+@\S+\.\S+/.test(email)) newErrors.email = 'Enter a valid email';
    if (!password.trim()) newErrors.password = 'Password is required';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleLogin = async () => {
    if (!validateForm()) return;
    setLoading(true);
    try {
      const response = await login(email.trim().toLowerCase(), password);
      const data = response.data || response;

      if (data.msg === 'done') {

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

        const cartData = await AsyncStorage.getItem('cartData');
        if (cartData) {
          router.replace('/checkout');
        } else {
          router.replace('/(tabs)');
        }
      } else {
        Alert.alert('Error', data.error || 'Login failed. Please try again.');
      }
    } catch {
      Alert.alert('Error', 'Network error. Please check your connection.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar style="light" />

      <View style={styles.imageWrapper}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <MaterialIcons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <Image source={require('@/assets/images/login.png')} style={styles.image} />
        <View style={styles.overlay} />
        <View style={styles.brand}>
          <View style={styles.brandTitleWrapper}>
            <MaterialIcons name="fastfood" size={28} color="#fff" style={styles.brandIcon} />
            <Text style={styles.brandTitle}>Tiffinly</Text>
          </View>
          <Text style={styles.brandSubtitle}>Subscription Based Food Delivery App</Text>
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.heading}>Welcome Back!</Text>
        <Text style={styles.subHeading}>Please enter your details to sign in.</Text>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>Email</Text>
          <TextInput
            placeholder="user@example.com"
            placeholderTextColor="#94a3b8"
            style={[styles.input, errors.email && styles.inputError]}
            value={email}
            onChangeText={text => { setEmail(text); if (errors.email) setErrors(p => ({ ...p, email: null })); }}
            keyboardType="email-address"
            autoCapitalize="none"
          />
          {errors.email && <Text style={styles.errorText}>{errors.email}</Text>}
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>Password</Text>
          <View style={styles.passwordContainer}>
            <TextInput
              placeholder="••••••••"
              placeholderTextColor="#94a3b8"
              style={[styles.passwordInput, errors.password && styles.inputError]}
              value={password}
              onChangeText={text => { setPassword(text); if (errors.password) setErrors(p => ({ ...p, password: null })); }}
              secureTextEntry={!showPassword}
            />
            <TouchableOpacity style={styles.eyeIcon} onPress={() => setShowPassword(!showPassword)}>
              <MaterialIcons name={showPassword ? 'visibility' : 'visibility-off'} size={20} color="#94a3b8" />
            </TouchableOpacity>
          </View>
          {errors.password && <Text style={styles.errorText}>{errors.password}</Text>}
        </View>

        <TouchableOpacity style={styles.forgotWrapper} onPress={() => router.push('/forgot' as any)}>
          <Text style={styles.forgot}>Forgot Password?</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.loginBtn, loading && styles.loginBtnDisabled]}
          onPress={handleLogin}
          disabled={loading}
        >
          {loading ? <ActivityIndicator size="small" color="#fff" /> : <Text style={styles.loginText}>Log In</Text>}
        </TouchableOpacity>

        <View style={styles.footerContainer}>
          <Text style={styles.footerText}>Don't have an account?</Text>
          <TouchableOpacity onPress={() => router.push('/signup' as any)}>
            <Text style={styles.signup}> Sign Up</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  imageWrapper: { height: '38%', position: 'relative' },
  backButton: { position: 'absolute', top: 50, left: 20, zIndex: 10, width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(0,0,0,0.3)', justifyContent: 'center', alignItems: 'center' },
  image: { width: '100%', height: '100%' },
  overlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.45)' },
  brand: { position: 'absolute', bottom: 30, left: 24 },
  brandTitleWrapper: { flexDirection: 'row', alignItems: 'center' },
  brandIcon: { marginRight: 8 },
  brandTitle: { color: '#fff', fontSize: 26, fontWeight: '800' },
  brandSubtitle: { color: '#e5e7eb', marginTop: 4, marginBottom: 10 },
  card: { flex: 1, backgroundColor: '#fff', marginTop: -24, borderTopLeftRadius: 32, borderTopRightRadius: 32, paddingHorizontal: 24, paddingTop: 32 },
  heading: { fontSize: 24, fontWeight: '700', color: '#0f172a' },
  subHeading: { fontSize: 14, color: '#64748b', marginTop: 6, marginBottom: 28 },
  inputGroup: { marginBottom: 18 },
  label: { fontSize: 12, fontWeight: '700', color: '#334155', marginBottom: 6 },
  input: { height: 50, backgroundColor: '#f1f5f9', borderRadius: 14, paddingHorizontal: 16, fontSize: 14, color: '#0f172a' },
  passwordContainer: { position: 'relative' },
  passwordInput: { height: 50, backgroundColor: '#f1f5f9', borderRadius: 14, paddingHorizontal: 16, paddingRight: 50, fontSize: 14, color: '#0f172a' },
  eyeIcon: { position: 'absolute', right: 16, top: 15, padding: 5 },
  forgotWrapper: { alignItems: 'flex-end', marginBottom: 24 },
  forgot: { fontSize: 12, color: PRIMARY, fontWeight: '600' },
  loginBtn: { height: 48, backgroundColor: PRIMARY, borderRadius: 20, justifyContent: 'center', alignItems: 'center', marginBottom: 28 },
  loginBtnDisabled: { backgroundColor: '#9ca3af' },
  loginText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  inputError: { borderColor: '#ef4444', borderWidth: 1.5 },
  errorText: { color: '#ef4444', fontSize: 12, marginTop: 4, marginLeft: 4 },
  footerContainer: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center' },
  footerText: { textAlign: 'center', fontSize: 14, color: '#64748b' },
  signup: { color: PRIMARY, fontWeight: '700' },
});
