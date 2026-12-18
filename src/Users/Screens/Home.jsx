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
import { getProductCategories } from '../utils/catalog';

export default function Home({ onNavigate, onAddToCart, user }) {
  const { products, isLoading, error, retry } = useProducts();
  const categories = getProductCategories(products);
  const displayName = user?.name || user?.fullName || user?.username || 'there';

  return (
    <ScrollView
      className="flex-1"
      contentContainerClassName="px-4 pb-28 pt-5"
      showsVerticalScrollIndicator={false}
    >
      <View className="rounded-[26px] bg-primary px-5 py-6">
        <Text className="text-xs font-semibold uppercase tracking-[1.5px] text-secondary-light">
          Fashion Hub &amp; Dress Studio
        </Text>
        <Text className="mt-3 text-3xl font-extrabold leading-9 text-surface">
          Find your{'\n'}next favorite look.
        </Text>
        <Text className="mt-2 text-sm leading-5 text-surface/80">
          Welcome, {displayName}. Discover styles made for you.
        </Text>
        <Pressable
          accessibilityRole="button"
          onPress={() => onNavigate('Shop')}
          className="mt-5 min-h-11 flex-row items-center self-start rounded-full bg-secondary px-5"
        >
          <Text className="text-sm font-bold text-text">Explore the collection</Text>
          <Text className="ml-2 text-base font-bold text-text">→</Text>
        </Pressable>
      </View>

      <View className="mt-7 flex-row items-end justify-between">
        <View>
          <Text className="text-xl font-extrabold text-primary">Shop by category</Text>
          <Text className="mt-1 text-xs text-muted">Find a style for every moment</Text>
        </View>
        <Pressable
          accessibilityRole="button"
          onPress={() => onNavigate('Shop')}
          className="py-1"
        >
          <Text className="text-xs font-bold text-primary">View all</Text>
        </Pressable>
      </View>
      {categories.length ? (
        <ScrollView
          horizontal
          className="mt-4"
          contentContainerClassName="gap-2"
          showsHorizontalScrollIndicator={false}
        >
          {categories.map((category) => (
            <Pressable
              key={category}
              accessibilityRole="button"
              onPress={() => onNavigate('Shop', { category })}
              className="rounded-full border border-border bg-surface px-4 py-2.5"
            >
              <Text className="text-xs font-semibold text-text">{category}</Text>
            </Pressable>
          ))}
        </ScrollView>
      ) : null}

      <View className="mt-7 flex-row items-end justify-between">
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
        <View className="min-h-40 items-center justify-center">
          <ActivityIndicator color={colors.primary} />
          <Text className="mt-3 text-xs text-muted">Loading the latest styles...</Text>
        </View>
      ) : error ? (
        <View className="mt-4 rounded-2xl border border-danger/20 bg-surface p-5">
          <Text accessibilityRole="alert" className="text-sm text-danger">{error}</Text>
          <Pressable accessibilityRole="button" onPress={retry} className="mt-3 self-start">
            <Text className="text-sm font-bold text-primary">Try again</Text>
          </Pressable>
        </View>
      ) : products.length ? (
        <ScrollView
          horizontal
          className="mt-4"
          contentContainerClassName="gap-3"
          showsHorizontalScrollIndicator={false}
        >
          {products.slice(0, 10).map((product, index) => (
            <ProductCard
              key={product.id ?? product.product_id ?? `${product.name}-${index}`}
              product={product}
              onAddToCart={onAddToCart}
              style={styles.featuredCard}
            />
          ))}
        </ScrollView>
      ) : (
        <View className="mt-4 rounded-2xl bg-surface p-5">
          <Text className="text-sm text-muted">No styles are available right now.</Text>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  featuredCard: {
    width: 205,
  },
});
