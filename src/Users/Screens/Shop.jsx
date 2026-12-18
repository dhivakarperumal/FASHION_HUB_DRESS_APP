import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { colors } from '../../theme/colors';
import ProductCard from '../Components/ProductCard';
import useProducts from '../hooks/useProducts';
import { getProductCategories } from '../utils/catalog';

export default function Shop({
  onAddToCart,
  onBuyNow,
  onOpenProduct,
  onToggleWishlist,
  wishlistIds,
  initialCategory,
  initialGender,
}) {
  const { products, isLoading, error, retry } = useProducts();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState(initialCategory || 'All');
  const [gender, setGender] = useState(initialGender || 'All');
  const categories = ['All', ...getProductCategories(products)];
  const genders = ['All', 'Men', 'Women', 'Kids', 'Unisex'];
  const visibleProducts = useMemo(() => {
    const searchTerm = search.trim().toLowerCase();
    return products.filter(product => {
      const matchesCategory =
        category === 'All' ||
        String(product?.category || '').toLowerCase() ===
          category.toLowerCase();
      const productGender = String(product?.gender || '')
        .trim()
        .toLowerCase();
      const selectedGender = gender.toLowerCase();
      const matchesGender =
        selectedGender === 'all' ||
        (selectedGender === 'kids'
          ? ['kids', 'girls', 'boys'].includes(productGender)
          : productGender === selectedGender);
      const searchableText = `${product?.name || ''} ${
        product?.category || ''
      } ${product?.description || ''}`.toLowerCase();
      return (
        matchesCategory &&
        matchesGender &&
        (!searchTerm || searchableText.includes(searchTerm))
      );
    });
  }, [category, gender, products, search]);

  return (
    <ScrollView
      className="flex-1"
      contentContainerClassName="px-4 pb-28 pt-5"
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      <Text className="text-2xl font-extrabold text-primary">
        Shop the collection
      </Text>
      <Text className="mt-1 text-sm text-muted">
        Explore our latest dresses and styles.
      </Text>

      <TextInput
        accessibilityLabel="Search products"
        value={search}
        onChangeText={setSearch}
        placeholder="Search styles or categories"
        placeholderTextColor={colors.muted}
        autoCapitalize="none"
        returnKeyType="search"
        className="mt-5 min-h-12 rounded-xl border border-border bg-surface px-4 text-sm text-text"
      />

      <ScrollView
        horizontal
        className="mt-4"
        contentContainerClassName="gap-2"
        showsHorizontalScrollIndicator={false}
      >
        {categories.map(item => {
          const selected = category === item;
          return (
            <Pressable
              key={item}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              onPress={() => setCategory(item)}
              className={`rounded-full border px-4 py-2.5 ${
                selected
                  ? 'border-primary bg-primary'
                  : 'border-border bg-surface'
              }`}
            >
              <Text
                className={`text-xs font-semibold ${
                  selected ? 'text-surface' : 'text-text'
                }`}
              >
                {item}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <Text className="mb-2 mt-4 text-xs font-bold uppercase tracking-wide text-muted">
        Shop by gender
      </Text>
      <ScrollView
        horizontal
        contentContainerClassName="gap-2"
        showsHorizontalScrollIndicator={false}
      >
        {genders.map(item => {
          const selected = gender === item;
          return (
            <Pressable
              key={item}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              onPress={() => setGender(item)}
              className={`rounded-full border px-4 py-2 ${
                selected
                  ? 'border-primary bg-primary'
                  : 'border-border bg-surface'
              }`}
            >
              <Text
                className={`text-xs font-semibold ${
                  selected ? 'text-surface' : 'text-text'
                }`}
              >
                {item === 'All' ? 'All genders' : item}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {isLoading ? (
        <View className="min-h-56 items-center justify-center">
          <ActivityIndicator color={colors.primary} />
          <Text className="mt-3 text-xs text-muted">Loading products...</Text>
        </View>
      ) : error ? (
        <View className="mt-5 rounded-2xl border border-danger/20 bg-surface p-5">
          <Text accessibilityRole="alert" className="text-sm text-danger">
            {error}
          </Text>
          <Pressable
            accessibilityRole="button"
            onPress={retry}
            className="mt-3 self-start"
          >
            <Text className="text-sm font-bold text-primary">Try again</Text>
          </Pressable>
        </View>
      ) : visibleProducts.length ? (
        <>
          <Text className="mb-3 mt-5 text-xs font-semibold text-muted">
            {visibleProducts.length}{' '}
            {visibleProducts.length === 1 ? 'style' : 'styles'}
          </Text>
          <View className="flex-row flex-wrap justify-between gap-y-3">
            {visibleProducts.map((product, index) => (
              <ProductCard
                key={
                  product.id ?? product.product_id ?? `${product.name}-${index}`
                }
                product={product}
                onAddToCart={onAddToCart}
                onBuyNow={onBuyNow}
                onOpenProduct={onOpenProduct}
                onToggleWishlist={onToggleWishlist}
                isWishlisted={wishlistIds?.has(
                  String(product.id ?? product.product_id),
                )}
                style={styles.productCard}
              />
            ))}
          </View>
        </>
      ) : (
        <View className="mt-5 rounded-2xl bg-surface p-5">
          <Text className="text-sm font-semibold text-text">
            No matching styles
          </Text>
          <Text className="mt-1 text-xs leading-5 text-muted">
            Try another search or choose a different category.
          </Text>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  productCard: {
    width: '48.5%',
  },
});
