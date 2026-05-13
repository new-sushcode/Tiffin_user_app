import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import { useRouter, usePathname } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import COLORS from '@/constants/colors';

const PRIMARY = COLORS.primary;

interface NavItemProps {
  icon: string;
  label: string;
  active?: boolean;
  onPress?: () => void;
  iconFamily?: 'ionicons' | 'material';
}

function NavItem({ icon, label, active = false, onPress, iconFamily = 'ionicons' }: NavItemProps) {
  const color = active ? PRIMARY : '#9b9b9b';
  return (
    <TouchableOpacity style={styles.navItem} onPress={onPress}>
      {iconFamily === 'material'
        ? <MaterialIcons name={icon as any} size={24} color={color} />
        : <Ionicons name={icon as any} size={24} color={color} />}
      <Text style={[styles.label, active && { color: PRIMARY }]}>{label}</Text>
    </TouchableOpacity>
  );
}

export default function BottomNav() {
  const router = useRouter();
  const pathname = usePathname();

  const isHome = pathname === '/' || pathname === '/index' || pathname === '/(tabs)' || pathname === '/(tabs)/index' || pathname === '/(tabs)/';
  const isPlan = pathname.includes('explore') || pathname.includes('subscription');

  return (
    <>
      <View style={styles.container}>
        <NavItem
          icon="home"
          label="Home"
          active={isHome}
          onPress={() => router.push('/(tabs)' as any)}
        />

        <NavItem
          icon="search"
          label="Search"
          active={pathname === '/search'}
          onPress={() => router.push('/search')}
        />

        {/* Spacer for FAB */}
        <View style={{ width: 72 }} />

        <NavItem
          icon="receipt-long"
          label="My Plan"
          active={isPlan}
          onPress={async () => {
            const userId = await AsyncStorage.getItem('user_id');
            if (userId) router.push('/subscription' as any);
            else router.push('/login' as any);
          }}
          iconFamily="material"
        />

        <NavItem
          icon="person"
          label="Account"
          active={pathname === '/account'}
          onPress={() => router.push('/account' as any)}
        />
      </View>

      <View style={styles.fabWrap}>
        <TouchableOpacity style={styles.fab} onPress={() => router.push('/cart' as any)}>
          <Ionicons name="bag" size={20} color="#fff" />
        </TouchableOpacity>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    left: 12,
    right: 12,
    bottom: 18,
    height: 72,
    backgroundColor: '#fff',
    borderRadius: 20,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    elevation: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
  },
  navItem: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 64,
  },
  label: {
    fontSize: 10,
    marginTop: 4,
    color: '#9b9b9b',
    fontWeight: '700',
  },
  fabWrap: {
    position: 'absolute',
    left: '50%',
    bottom: 48,
    transform: [{ translateX: -26 }],
    zIndex: 10,
  },
  fab: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: PRIMARY,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 6,
    shadowColor: PRIMARY,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 8,
  },
});
