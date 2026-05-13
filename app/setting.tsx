import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, TextInput, TouchableOpacity,
  ScrollView, Modal, Alert, ActivityIndicator, Image, Pressable,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as ImagePicker from 'expo-image-picker';

import { getUser, updateUser, updatePassword } from '@/src/api/api';
import { Loader } from '@/components/service';
import COLORS from '@/constants/colors';

const PRIMARY = COLORS.primary;

const COUNTRY_CODES = [
  { code: '+1', name: 'US', country: 'United States' },
  { code: '+91', name: 'IN', country: 'India' },
  { code: '+44', name: 'UK', country: 'United Kingdom' },
  { code: '+61', name: 'AU', country: 'Australia' },
];

export default function SettingScreen() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<'basic' | 'password'>('basic');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [showImg, setShowImg] = useState('');
  const [localImg, setLocalImg] = useState('');
  const [countryCode, setCountryCode] = useState('+91');
  const [countryName, setCountryName] = useState('IN');
  const [showCountryPicker, setShowCountryPicker] = useState(false);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const userId = await AsyncStorage.getItem('user_id');
        if (!userId) { router.replace('/login' as any); return; }
        const data = await getUser(userId);
        const user = data.data;
        setName(user.name || '');
        setEmail(user.email || '');
        setPhone(user.phone || '');
        setShowImg(user.img || '');
        const found = COUNTRY_CODES.find(c => c.code === user.country);
        if (found) { setCountryCode(found.code); setCountryName(found.name); }
      } catch {
        Alert.alert('Error', 'Failed to load user data');
      } finally {
        setInitialLoading(false);
      }
    })();
  }, []);

  const pickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission required', 'Please allow access to your photo library to change profile picture.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });
    if (!result.canceled && result.assets[0]) {
      setLocalImg(result.assets[0].uri);
    }
  };

  const validateBasic = () => {
    const errs: Record<string, string> = {};
    if (!name.trim()) errs.name = 'Full name is required';
    if (!email.trim()) errs.email = 'Email is required';
    else if (!/\S+@\S+\.\S+/.test(email)) errs.email = 'Please enter a valid email';
    if (!phone.trim()) errs.phone = 'Phone number is required';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const validatePassword = () => {
    const errs: Record<string, string> = {};
    if (!password.trim()) errs.password = 'Password is required';
    else if (password.length < 6) errs.password = 'Password must be at least 6 characters';
    if (!confirmPassword.trim()) errs.confirmPassword = 'Confirm password is required';
    else if (password !== confirmPassword) errs.confirmPassword = 'Passwords do not match';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSaveBasic = async () => {
    if (!validateBasic()) return;
    setLoading(true);
    try {
      const userId = await AsyncStorage.getItem('user_id');
      if (!userId) { Alert.alert('Error', 'Please login to continue'); return; }
      await updateUser({ user_id: userId, name: name.trim(), email: email.trim(), phone: phone.trim(), country: countryCode });
      await AsyncStorage.setItem('user_name', name.trim());
      Alert.alert('Success', 'Profile updated successfully!');
    } catch {
      Alert.alert('Error', 'Failed to update profile. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleSavePassword = async () => {
    if (!validatePassword()) return;
    setLoading(true);
    try {
      const userId = await AsyncStorage.getItem('user_id');
      if (!userId) { Alert.alert('Error', 'Please login to continue'); return; }
      await updatePassword(userId, password.trim());
      Alert.alert('Success', 'Password updated successfully!');
      setPassword('');
      setConfirmPassword('');
    } catch {
      Alert.alert('Error', 'Failed to update password. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (initialLoading) return <Loader />;

  const displayImg = localImg || showImg;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <StatusBar style="dark" backgroundColor="#fff" />

      <View style={styles.header}>
        <Pressable style={styles.backBtn} onPress={() => router.back()}>
          <MaterialIcons name="arrow-back" size={24} color="#333" />
        </Pressable>
        <Text style={styles.headerTitle}>Account Settings</Text>
        <View style={{ width: 48 }} />
      </View>

      <View style={styles.body}>
        {/* Avatar with edit button */}
        <View style={styles.avatarSection}>
          <View style={styles.avatarWrap}>
            {displayImg ? (
              <Image source={{ uri: displayImg }} style={styles.avatar} />
            ) : (
              <View style={[styles.avatar, styles.avatarPlaceholder]}>
                <MaterialIcons name="person" size={40} color={PRIMARY} />
              </View>
            )}
            <TouchableOpacity style={styles.editBadge} onPress={pickImage}>
              <MaterialIcons name="camera-alt" size={16} color="#fff" />
            </TouchableOpacity>
          </View>
          <TouchableOpacity onPress={pickImage}>
            <Text style={styles.changePhotoText}>Change Photo</Text>
          </TouchableOpacity>
        </View>

        {/* Tabs */}
        <View style={styles.tabsWrap}>
          <View style={styles.tabs}>
            {(['basic', 'password'] as const).map(tab => (
              <TouchableOpacity
                key={tab}
                style={[styles.tab, activeTab === tab && styles.activeTab]}
                onPress={() => { setActiveTab(tab); setErrors({}); }}
              >
                <Text style={[styles.tabText, activeTab === tab && styles.activeTabText]}>
                  {tab === 'basic' ? 'Basic Info' : 'Password'}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          {activeTab === 'basic' && (
            <>
              <Field label="Full Name" error={errors.name}>
                <TextInput
                  style={[styles.input, errors.name && styles.inputError]}
                  value={name}
                  onChangeText={setName}
                  placeholder="Your full name"
                  placeholderTextColor="#999"
                />
              </Field>

              <Field label="Email Address" error={errors.email}>
                <TextInput
                  style={[styles.input, errors.email && styles.inputError]}
                  value={email}
                  onChangeText={setEmail}
                  placeholder="Your email"
                  placeholderTextColor="#999"
                  keyboardType="email-address"
                  autoCapitalize="none"
                />
              </Field>

              <Field label="Phone Number" error={errors.phone}>
                <View style={styles.phoneRow}>
                  <TouchableOpacity style={styles.countryBtn} onPress={() => setShowCountryPicker(true)}>
                    <Text style={styles.countryText}>{countryCode}</Text>
                    <MaterialIcons name="arrow-drop-down" size={20} color="#555" />
                  </TouchableOpacity>
                  <TextInput
                    style={[styles.phoneInput, errors.phone && styles.inputError]}
                    value={phone}
                    onChangeText={setPhone}
                    placeholder="Phone number"
                    placeholderTextColor="#999"
                    keyboardType="phone-pad"
                  />
                </View>
              </Field>

              <TouchableOpacity
                style={[styles.saveBtn, loading && styles.saveBtnDisabled]}
                onPress={handleSaveBasic}
                disabled={loading}
              >
                {loading
                  ? <ActivityIndicator color="#fff" />
                  : <Text style={styles.saveBtnText}>Save Changes</Text>}
              </TouchableOpacity>
            </>
          )}

          {activeTab === 'password' && (
            <>
              <Field label="New Password" error={errors.password}>
                <View style={styles.passRow}>
                  <TextInput
                    style={[styles.passInput, errors.password && styles.inputError]}
                    value={password}
                    onChangeText={setPassword}
                    placeholder="Enter new password"
                    placeholderTextColor="#999"
                    secureTextEntry={!showPassword}
                  />
                  <TouchableOpacity style={styles.eyeBtn} onPress={() => setShowPassword(p => !p)}>
                    <MaterialIcons name={showPassword ? 'visibility' : 'visibility-off'} size={20} color="#999" />
                  </TouchableOpacity>
                </View>
              </Field>

              <Field label="Confirm Password" error={errors.confirmPassword}>
                <View style={styles.passRow}>
                  <TextInput
                    style={[styles.passInput, errors.confirmPassword && styles.inputError]}
                    value={confirmPassword}
                    onChangeText={setConfirmPassword}
                    placeholder="Confirm new password"
                    placeholderTextColor="#999"
                    secureTextEntry={!showConfirmPassword}
                  />
                  <TouchableOpacity style={styles.eyeBtn} onPress={() => setShowConfirmPassword(p => !p)}>
                    <MaterialIcons name={showConfirmPassword ? 'visibility' : 'visibility-off'} size={20} color="#999" />
                  </TouchableOpacity>
                </View>
              </Field>

              <TouchableOpacity
                style={[styles.saveBtn, loading && styles.saveBtnDisabled]}
                onPress={handleSavePassword}
                disabled={loading}
              >
                {loading
                  ? <ActivityIndicator color="#fff" />
                  : <Text style={styles.saveBtnText}>Update Password</Text>}
              </TouchableOpacity>
            </>
          )}
        </ScrollView>
      </View>

      {/* Country Picker Modal */}
      <Modal transparent visible={showCountryPicker} animationType="slide" onRequestClose={() => setShowCountryPicker(false)}>
        <View style={styles.overlay}>
          <View style={styles.pickerCard}>
            <Text style={styles.pickerTitle}>Select Country Code</Text>
            {COUNTRY_CODES.map(c => (
              <TouchableOpacity
                key={c.name}
                style={styles.pickerRow}
                onPress={() => { setCountryCode(c.code); setCountryName(c.name); setShowCountryPicker(false); }}
              >
                <Text style={styles.pickerCode}>{c.code}</Text>
                <Text style={styles.pickerCountry}>{c.country}</Text>
                {countryCode === c.code && <MaterialIcons name="check" size={18} color={PRIMARY} />}
              </TouchableOpacity>
            ))}
            <TouchableOpacity style={styles.pickerClose} onPress={() => setShowCountryPicker(false)}>
              <Text style={styles.pickerCloseText}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <View style={{ marginBottom: 16 }}>
      <Text style={styles.label}>{label}</Text>
      {children}
      {error ? <Text style={styles.errorText}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#fff' },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 4, paddingVertical: 4, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#f0f0f0' },
  backBtn: { width: 48, height: 48, justifyContent: 'center', alignItems: 'center' },
  headerTitle: { flex: 1, textAlign: 'center', fontSize: 18, fontWeight: '700', color: '#130e1b' },
  body: { flex: 1, backgroundColor: COLORS.secondary },

  avatarSection: { alignItems: 'center', paddingVertical: 20, backgroundColor: '#fff' },
  avatarWrap: { position: 'relative', marginBottom: 8 },
  avatar: { width: 90, height: 90, borderRadius: 45 },
  avatarPlaceholder: { backgroundColor: '#EEE6F6', justifyContent: 'center', alignItems: 'center' },
  editBadge: {
    position: 'absolute', bottom: 0, right: 0,
    width: 28, height: 28, borderRadius: 14,
    backgroundColor: PRIMARY, justifyContent: 'center', alignItems: 'center',
    borderWidth: 2, borderColor: '#fff',
  },
  changePhotoText: { fontSize: 13, fontWeight: '600', color: PRIMARY },

  tabsWrap: { paddingHorizontal: 16, paddingVertical: 12, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#f0f0f0' },
  tabs: { flexDirection: 'row', backgroundColor: COLORS.secondary, borderRadius: 12, padding: 4 },
  tab: { flex: 1, alignItems: 'center', paddingVertical: 10, borderRadius: 8 },
  activeTab: { backgroundColor: PRIMARY },
  tabText: { fontWeight: '600', color: '#777' },
  activeTabText: { color: '#fff' },

  content: { padding: 16, paddingBottom: 40 },
  label: { fontSize: 13, fontWeight: '600', color: '#555', marginBottom: 6 },
  input: { backgroundColor: '#fff', borderRadius: 12, paddingHorizontal: 14, height: 50, fontSize: 15, color: '#130e1b', borderWidth: 1, borderColor: '#e8e8e8' },
  inputError: { borderColor: '#EF4444' },
  errorText: { color: '#EF4444', fontSize: 12, marginTop: 4, marginLeft: 4 },

  phoneRow: { flexDirection: 'row', gap: 10 },
  countryBtn: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderRadius: 12, paddingHorizontal: 12, height: 50, borderWidth: 1, borderColor: '#e8e8e8', gap: 4 },
  countryText: { fontWeight: '600', color: '#130e1b', fontSize: 14 },
  phoneInput: { flex: 1, backgroundColor: '#fff', borderRadius: 12, paddingHorizontal: 14, height: 50, fontSize: 15, color: '#130e1b', borderWidth: 1, borderColor: '#e8e8e8' },

  passRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderRadius: 12, borderWidth: 1, borderColor: '#e8e8e8' },
  passInput: { flex: 1, paddingHorizontal: 14, height: 50, fontSize: 15, color: '#130e1b' },
  eyeBtn: { paddingHorizontal: 14 },

  saveBtn: { marginTop: 8, backgroundColor: PRIMARY, borderRadius: 14, height: 54, alignItems: 'center', justifyContent: 'center' },
  saveBtnDisabled: { opacity: 0.6 },
  saveBtnText: { color: '#fff', fontSize: 16, fontWeight: '700' },

  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  pickerCard: { backgroundColor: '#fff', borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 20 },
  pickerTitle: { fontSize: 17, fontWeight: '700', color: '#130e1b', marginBottom: 16 },
  pickerRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: '#f0f0f0', gap: 12 },
  pickerCode: { fontWeight: '700', color: PRIMARY, width: 44 },
  pickerCountry: { flex: 1, fontSize: 15, color: '#130e1b' },
  pickerClose: { marginTop: 12, alignItems: 'center', paddingVertical: 14, backgroundColor: COLORS.secondary, borderRadius: 12 },
  pickerCloseText: { fontWeight: '700', color: '#555' },
});
