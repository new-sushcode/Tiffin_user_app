import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import COLORS from '@/constants/colors';

export default function Headline() {
  const [greeting, setGreeting] = useState('Good Evening');
  const [userName, setUserName] = useState('Guest');

  useEffect(() => {
    const hour = new Date().getHours();
    if (hour < 12) setGreeting('Good Morning');
    else if (hour < 16) setGreeting('Good Afternoon');
    else setGreeting('Good Evening');

    AsyncStorage.getItem('user_name').then(name => {
      if (name) setUserName(name);
    });
  }, []);

  return (
    <View style={styles.wrap}>
      <View style={styles.separator} />
      <Text style={styles.greeting}>
        {greeting}, <Text style={styles.userName}>{userName}</Text>
      </Text>
      <Text style={styles.sub}>What are you craving tonight?</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingHorizontal: 16, paddingBottom: 6 },
  separator: {
    height: 1,
    backgroundColor: '#E0E0E0',
    marginHorizontal: -16,
    marginBottom: 16,
    marginTop: 10,
  },
  greeting: { fontSize: 26, fontWeight: '800', color: '#222' },
  userName: { color: COLORS.primary },
  sub: { fontSize: 13, color: '#7b7b7b', marginTop: 4 },
});
