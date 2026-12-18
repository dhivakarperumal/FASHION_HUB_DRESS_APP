import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { colors } from '../../theme/colors';
import ProductCard from '../Components/ProductCard';
import useProducts from '../hooks/useProducts';

export default function FeaturedSection({ onNavigate, onAddToCart }) {
  const { products, isLoading, error, retry } = useProducts();

  return (
    <View className="mt-7">
      <View className="mb-4 flex-row items-end justify-between">
        <View>
          <Text className="text-xl font-extrabold text-primary">Featured styles</Text>
          <Text className="mt-1 text-xs text-muted">Fresh picks from our collection</Text>
        </View>
        <Pressable
          accessibilityRole="button"
          onPress={() => onNavigate('Shop')}
          className="py-1"
        >
          <Text className="text-xs font-bold text-primary">Shop all</Text>
        </Pressable>
      </View>

      {isLoading ? (
        <View className="min-h-40 items-center justify-center rounded-2xl bg-surface">
          <ActivityIndicator color={colors.primary} />
          <Text className="mt-3 text-xs text-muted">Loading the latest styles...</Text>
        </View>
      ) : error ? (
        <View className="rounded-2xl border border-danger/20 bg-surface p-5">
          <Text accessibilityRole="alert" className="text-sm text-danger">{error}</Text>
          <Pressable accessibilityRole="button" onPress={retry} className="mt-3 self-start">
            <Text className="text-sm font-bold text-primary">Try again</Text>
          </Pressable>
        </View>
      ) : products.length ? (
        <ScrollView
          horizontal
          contentContainerClassName="gap-3"
          showsHorizontalScrollIndicator={false}
        >
          {products.slice(0, 10).map((product, index) => (
            <ProductCard
              key={product.id ?? product.product_id ?? `${product.name}-${index}`}
              product={product}
              onAddToCart={onAddToCart}
              style={styles.productCard}
            />
          ))}
        </ScrollView>
      ) : (
        <View className="rounded-2xl bg-surface p-5">
          <Text className="text-sm text-muted">No styles are available right now.</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  productCard: {
    width: 205,
  },
});
