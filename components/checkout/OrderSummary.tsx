import React from 'react';
import { View, Text, StyleSheet, Image } from 'react-native';
import COLORS from '@/constants/colors';

function CartItemRow({ title, subtitle, image, price, selectedDays, category }: {
  title: string; subtitle: string; image: string;
  price: string; selectedDays: string[]; category?: string;
}) {
  return (
    <View style={styles.itemRow}>
      <Image source={{ uri: image }} style={styles.itemImage} />
      <View style={{ flex: 1 }}>
        <View style={styles.itemTop}>
          <Text style={styles.itemTitle}>{title}</Text>
          <View style={styles.itemRight}>
            {category ? <Text style={styles.itemCategory}>{category}</Text> : null}
            <Text style={styles.itemPrice}>{price}</Text>
          </View>
        </View>
        <Text style={styles.itemSub}>{subtitle}</Text>
        {selectedDays?.length > 0 && (
          <View style={styles.daysRow}>
            {selectedDays.map((day, i) => (
              <View key={i} style={styles.dayChip}>
                <Text style={styles.dayText}>{day}</Text>
              </View>
            ))}
          </View>
        )}
      </View>
    </View>
  );
}

interface Props { cartData: any; }

export default function OrderSummary({ cartData }: Props) {
  if (!cartData || !Array.isArray(cartData.cart)) return null;

  return (
    <>
      <Text style={styles.sectionTitle}>Order Summary</Text>
      <View style={styles.card}>
        {cartData.cart.map((item: any, i: number) => (
          <CartItemRow
            key={i}
            title={item.name}
            subtitle={`Qty: ${item.qty}`}
            image={item.img}
            price={`${cartData.currency || ''}${item.cal_price}`}
            selectedDays={item.selectedDays || []}
            category={item.category}
          />
        ))}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  sectionTitle: { fontSize: 18, fontWeight: '700', marginBottom: 12, marginTop: 20 },
  card: { borderRadius: 12, marginBottom: 16 },
  itemRow: { flexDirection: 'row', marginBottom: 12, backgroundColor: '#fff', padding: 10, borderRadius: 10 },
  itemImage: { width: 44, height: 44, borderRadius: 8, marginRight: 12 },
  itemTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  itemTitle: { fontWeight: '600', fontSize: 14, flex: 1 },
  itemRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  itemCategory: { fontSize: 10, color: '#666', fontWeight: '500', backgroundColor: '#f0f0f0', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 8 },
  itemPrice: { fontWeight: '700' },
  itemSub: { fontSize: 12, color: '#666' },
  daysRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 4, marginTop: 8 },
  dayChip: { backgroundColor: '#ece8f3', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 12 },
  dayText: { fontSize: 11, color: COLORS.primary, fontWeight: '500' },
});
