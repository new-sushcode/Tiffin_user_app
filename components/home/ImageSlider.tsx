import React from 'react';
import { ScrollView, Image, StyleSheet, Dimensions } from 'react-native';

const { width } = Dimensions.get('window');
const MARGIN = 18;

export default function ImageSlider({ banners }: { banners: any[] }) {
  if (!banners || banners.length === 0) return null;

  return (
    <ScrollView
      horizontal
      pagingEnabled
      showsHorizontalScrollIndicator={false}
      style={styles.container}
    >
      {banners.map((banner, index) => (
        <Image
          key={index}
          source={{ uri: banner.img }}
          style={styles.image}
          resizeMode="cover"
        />
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { height: 160, marginTop: 15, paddingHorizontal: MARGIN },
  image: { width: width - MARGIN * 2, height: 160, borderRadius: 16, marginRight: 12 },
});
