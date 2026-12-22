import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import ChevronDownIcon from 'lucide-react-native/icons/chevron-down';
import ChevronLeftIcon from 'lucide-react-native/icons/chevron-left';
import ChevronRightIcon from 'lucide-react-native/icons/chevron-right';
import CheckIcon from 'lucide-react-native/icons/check';
import SearchIcon from 'lucide-react-native/icons/search';
import SlidersHorizontalIcon from 'lucide-react-native/icons/sliders-horizontal';
import XIcon from 'lucide-react-native/icons/x';
import { colors } from '../../theme/colors';
import PageContainer from '../Components/PageContainer';
import ProductCard from '../Components/ProductCard';
import { showToast } from '../Components/Toast';
import { ProductGridSkeleton } from '../Components/Skeleton';
import ShopFilterDrawer from './ShopFilterDrawer';
import useProducts from '../hooks/useProducts';
import {
  getProductCategories,
  getProductPrice,
  getProductSizes,
  getProductVariants,
} from '../utils/catalog';

const PRODUCTS_PER_PAGE = 6;
const SHOP_SCROLL_CONTENT_STYLE = { paddingBottom: 160 };

const SORT_OPTIONS = [
  { value: 'featured', label: 'Popular' },
  { value: 'rating', label: 'Top rated' },
  { value: 'price-asc', label: 'Price: low to high' },
  { value: 'price-desc', label: 'Price: high to low' },
  { value: 'discount', label: 'Biggest discount' },
];

function getProductColors(product) {
  return getProductVariants(product)
    .map(variant => String(variant.colorName || variant.color || '').trim())
    .filter(color => color && color.toLowerCase() !== 'default');
}

function getProductRating(product) {
  return Number(product?.rating ?? product?.ratings) || 0;
}

function getProductDiscount(product) {
  const mrp = Number(product?.mrp) || 0;
  const price = getProductPrice(product);
  return mrp > 0 && price < mrp ? (mrp - price) / mrp : 0;
}

function matchesGender(productGender, selectedGender) {
  const gender = String(productGender || '').trim().toLowerCase();
  const selected = selectedGender.toLowerCase();
  if (selected === 'all') return true;
  if (selected === 'kids') return ['kids', 'girls', 'boys'].includes(gender);
  return gender === selected;
}

function getPaginationItems(currentPage, totalPages) {
  if (totalPages <= 5) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }
  const items = [1];
  const start = Math.max(2, currentPage - 1);
  const end = Math.min(totalPages - 1, currentPage + 1);
  if (start > 2) items.push('ellipsis-start');
  for (let page = start; page <= end; page += 1) {
    items.push(page);
  }
  if (end < totalPages - 1) items.push('ellipsis-end');
  items.push(totalPages);
  return items;
}

export default function Shop({
  onAddToCart,
  onBuyNow,
  onOpenProduct,
  onToggleWishlist,
  wishlistIds,
  pendingWishlistIds,
  addingCartIds,
  initialCategory,
  initialGender,
  initialSearch,
}) {
  const scrollViewRef = useRef(null);
  const { products, isLoading, error, retry } = useProducts();
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState(initialSearch || '');
  const [category, setCategory] = useState(initialCategory || 'All');
  const [subcategory, setSubcategory] = useState('All');
  const [gender, setGender] = useState(initialGender || 'All');
  const [sortBy, setSortBy] = useState('featured');
  const [priceLimit, setPriceLimit] = useState(null);
  const [selectedSizes, setSelectedSizes] = useState([]);
  const [selectedColors, setSelectedColors] = useState([]);
  const [rating, setRating] = useState(0);
  const [offersOnly, setOffersOnly] = useState(false);
  const [filtersVisible, setFiltersVisible] = useState(false);
  const [sortVisible, setSortVisible] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);

  const categories = useMemo(
    () => ['All', ...getProductCategories(products)],
    [products],
  );
  const subcategories = useMemo(
    () => [
      ...new Set(
        products
          .filter(
            product =>
              category !== 'All' &&
              String(product?.category || '').trim().toLowerCase() ===
                category.toLowerCase(),
          )
          .map(product => String(product?.subcategory || '').trim())
          .filter(Boolean),
      ),
    ],
    [category, products],
  );
  const sizeOptions = useMemo(
    () => [
      ...new Set(
        products.flatMap(product =>
          getProductVariants(product).flatMap(variant =>
            getProductSizes(variant, product),
          ),
        ),
      ),
    ],
    [products],
  );
  const colorOptions = useMemo(
    () => [...new Set(products.flatMap(getProductColors))],
    [products],
  );
  const maxPrice = useMemo(
    () => Math.max(0, ...products.map(getProductPrice)),
    [products],
  );
  const visibleProducts = useMemo(() => {
    const searchTerm = search.trim().toLowerCase();
    const filtered = products.filter(product => {
      const matchesCategory =
        category === 'All' ||
        String(product?.category || '').trim().toLowerCase() ===
          category.toLowerCase();
      const matchesSubcategory =
        subcategory === 'All' ||
        String(product?.subcategory || '').trim().toLowerCase() ===
          subcategory.toLowerCase();
      const matchesSelectedGender = matchesGender(product?.gender, gender);
      const searchableText = `${product?.name || ''} ${
        product?.category || ''
      } ${product?.subcategory || ''} ${product?.description || ''}`.toLowerCase();
      const matchesSearch =
        !searchTerm || searchableText.includes(searchTerm);
      const matchesPrice =
        priceLimit == null || getProductPrice(product) <= priceLimit;
      const productSizes = getProductVariants(product).flatMap(variant =>
        getProductSizes(variant, product),
      );
      const matchesSize =
        !selectedSizes.length ||
        selectedSizes.some(size => productSizes.includes(size));
      const productColors = getProductColors(product);
      const matchesColor =
        !selectedColors.length ||
        selectedColors.some(color => productColors.includes(color));
      const matchesRating = getProductRating(product) >= rating;
      const matchesOffer = !offersOnly || getProductDiscount(product) > 0;

      return (
        matchesCategory &&
        matchesSubcategory &&
        matchesSelectedGender &&
        matchesSearch &&
        matchesPrice &&
        matchesSize &&
        matchesColor &&
        matchesRating &&
        matchesOffer
      );
    });

    if (sortBy === 'featured') return filtered;
    return filtered.sort((first, second) => {
      if (sortBy === 'rating') {
        return getProductRating(second) - getProductRating(first);
      }
      if (sortBy === 'price-asc') {
        return getProductPrice(first) - getProductPrice(second);
      }
      if (sortBy === 'price-desc') {
        return getProductPrice(second) - getProductPrice(first);
      }
      return getProductDiscount(second) - getProductDiscount(first);
    });
  }, [
    category,
    gender,
    offersOnly,
    priceLimit,
    products,
    rating,
    search,
    subcategory,
    selectedColors,
    selectedSizes,
    sortBy,
  ]);

  const activeFilterCount =
    (category !== 'All' ? 1 : 0) +
    (subcategory !== 'All' ? 1 : 0) +
    (gender !== 'All' ? 1 : 0) +
    selectedSizes.length +
    selectedColors.length +
    (priceLimit != null ? 1 : 0) +
    (rating > 0 ? 1 : 0) +
    (offersOnly ? 1 : 0);
  const selectedSort =
    SORT_OPTIONS.find(option => option.value === sortBy) || SORT_OPTIONS[0];
  const totalPages = Math.max(
    1,
    Math.ceil(visibleProducts.length / PRODUCTS_PER_PAGE),
  );
  const safePage = Math.min(currentPage, totalPages);
  const paginatedProducts = useMemo(() => {
    const startIndex = (safePage - 1) * PRODUCTS_PER_PAGE;
    return visibleProducts.slice(startIndex, startIndex + PRODUCTS_PER_PAGE);
  }, [safePage, visibleProducts]);
  const paginationItems = useMemo(
    () => getPaginationItems(safePage, totalPages),
    [safePage, totalPages],
  );

  useEffect(() => {
    setCurrentPage(1);
  }, [
    category,
    gender,
    offersOnly,
    priceLimit,
    rating,
    search,
    selectedColors,
    selectedSizes,
    sortBy,
    subcategory,
  ]);

  const goToPage = page => {
    const nextPage = Math.min(Math.max(1, page), totalPages);
    if (nextPage === safePage) return;
    setCurrentPage(nextPage);
    scrollViewRef.current?.scrollTo({ y: 0, animated: true });
  };

  const toggleOption = (value, setOptions) => {
    setOptions(current =>
      current.includes(value)
        ? current.filter(option => option !== value)
        : [...current, value],
    );
  };

  const clearFilters = () => {
    setSearch('');
    setCategory('All');
    setSubcategory('All');
    setGender('All');
    setPriceLimit(null);
    setSelectedSizes([]);
    setSelectedColors([]);
    setRating(0);
    setOffersOnly(false);
    setSortBy('featured');
    showToast({
      type: 'info',
      title: 'Filters cleared',
      message: 'Showing all available styles.',
    });
  };

  const refreshProducts = async () => {
    setRefreshing(true);
    try {
      await retry();
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <>
      <ScrollView
        ref={scrollViewRef}
        className="flex-1"
        contentContainerStyle={SHOP_SCROLL_CONTENT_STYLE}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={refreshProducts}
          />
        }
      >
        <PageContainer className="pt-4">
        <View className="h-12 flex-row items-center rounded-full border border-border bg-surface px-4">
          <SearchIcon color={colors.muted} size={19} />
          <TextInput
            accessibilityLabel="Search products"
            value={search}
            onChangeText={setSearch}
            placeholder="Search products..."
            placeholderTextColor={colors.muted}
            autoCapitalize="none"
            returnKeyType="search"
            className="ml-3 h-full flex-1 text-sm text-text"
          />
          {search ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Clear search"
              onPress={() => setSearch('')}
              hitSlop={8}
            >
              <XIcon color={colors.muted} size={17} />
            </Pressable>
          ) : null}
        </View>

        <View className="mt-3 flex-row gap-3">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={
              activeFilterCount
                ? `Filters, ${activeFilterCount} active`
                : 'Filters'
            }
            onPress={() => setFiltersVisible(true)}
            className="min-h-11 flex-1 flex-row items-center justify-center gap-2 rounded-xl bg-primary px-3"
          >
            <SlidersHorizontalIcon color="#FFFFFF" size={17} />
            <Text className="text-sm font-bold text-surface">Filters</Text>
            {activeFilterCount ? (
              <View className="min-w-5 items-center rounded-full bg-secondary px-1">
                <Text className="text-[10px] font-extrabold text-primary-dark">
                  {activeFilterCount}
                </Text>
              </View>
            ) : null}
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Sort products, ${selectedSort.label}`}
            onPress={() => setSortVisible(true)}
            className="min-h-11 flex-[1.4] flex-row items-center justify-between rounded-xl border border-border bg-surface px-3"
          >
            <Text numberOfLines={1} className="flex-1 text-sm font-semibold text-text">
              Sort: {selectedSort.label}
            </Text>
            <ChevronDownIcon color={colors.primary} size={18} />
          </Pressable>
        </View>

        {error && products.length ? (
          <Text accessibilityRole="alert" className="mt-4 text-sm text-danger">
            {error}
          </Text>
        ) : null}
        {isLoading && !products.length ? (
          <ProductGridSkeleton className="mt-5" />
        ) : error && !products.length ? (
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
            <View className="mt-4 flex-row flex-wrap justify-between gap-y-3">
              {paginatedProducts.map((product, index) => (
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
                  isWishlistPending={pendingWishlistIds?.has(
                    String(product.id ?? product.product_id),
                  )}
                  isAddingToCart={addingCartIds?.has(
                    String(product.id ?? product.product_id),
                  )}
                  style={styles.productCard}
                />
              ))}
            </View>

            <View
              accessibilityLabel="Shop pagination"
              className="mb-2 mt-5 flex-row items-center justify-center gap-2"
            >
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Previous page"
                accessibilityState={{ disabled: safePage <= 1 }}
                disabled={safePage <= 1}
                onPress={() => goToPage(safePage - 1)}
                className={`h-10 w-10 items-center justify-center rounded-xl border border-border bg-surface ${
                  safePage <= 1 ? 'opacity-40' : ''
                }`}
              >
                <ChevronLeftIcon color={colors.primary} size={18} />
              </Pressable>

              {paginationItems.map(item =>
                typeof item === 'number' ? (
                  <Pressable
                    key={item}
                    accessibilityRole="button"
                    accessibilityLabel={`Page ${item}`}
                    accessibilityState={{ selected: item === safePage }}
                    onPress={() => goToPage(item)}
                    className={`h-10 min-w-10 items-center justify-center rounded-xl border px-3 ${
                      item === safePage
                        ? 'border-primary bg-primary'
                        : 'border-border bg-surface'
                    }`}
                  >
                    <Text
                      className={`text-sm font-bold ${
                        item === safePage ? 'text-surface' : 'text-text'
                      }`}
                    >
                      {item}
                    </Text>
                  </Pressable>
                ) : (
                  <Text
                    key={item}
                    className="px-1 text-sm font-semibold text-muted"
                  >
                    …
                  </Text>
                ),
              )}

              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Next page"
                accessibilityState={{ disabled: safePage >= totalPages }}
                disabled={safePage >= totalPages}
                onPress={() => goToPage(safePage + 1)}
                className={`h-10 w-10 items-center justify-center rounded-xl border border-border bg-surface ${
                  safePage >= totalPages ? 'opacity-40' : ''
                }`}
              >
                <ChevronRightIcon color={colors.primary} size={18} />
              </Pressable>
            </View>
          </>
        ) : (
          <View className="mt-5 rounded-2xl bg-surface p-5">
            <Text className="text-sm font-semibold text-text">
              No matching styles
            </Text>
            <Text className="mt-1 text-xs leading-5 text-muted">
              Try another search or choose a different filter.
            </Text>
          </View>
        )}
        </PageContainer>
      </ScrollView>

      <ShopFilterDrawer
        visible={filtersVisible}
        onClose={() => setFiltersVisible(false)}
        categories={categories}
        selectedCategory={category}
        onSelectCategory={value => {
          setCategory(value);
          setSubcategory('All');
        }}
        subcategories={subcategories}
        selectedSubcategory={subcategory}
        onSelectSubcategory={setSubcategory}
        selectedGender={gender}
        onSelectGender={setGender}
        sizes={sizeOptions}
        selectedSizes={selectedSizes}
        onToggleSize={size => toggleOption(size, setSelectedSizes)}
        colorOptions={colorOptions}
        selectedColors={selectedColors}
        onToggleColor={color => toggleOption(color, setSelectedColors)}
        priceLimit={priceLimit}
        maxPrice={maxPrice}
        onPriceChange={setPriceLimit}
        rating={rating}
        onSelectRating={setRating}
        offersOnly={offersOnly}
        onToggleOffers={() => setOffersOnly(current => !current)}
        resultsCount={visibleProducts.length}
        onClear={clearFilters}
      />

      <Modal
        visible={sortVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setSortVisible(false)}
      >
        <View className="flex-1 justify-end">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close sort options"
            onPress={() => setSortVisible(false)}
            className="absolute inset-0 bg-black/50"
          />
          <View className="rounded-t-3xl border-t border-border bg-surface px-5 pb-8 pt-5">
            <Text className="mb-3 text-lg font-extrabold text-primary">
              Sort products
            </Text>
            {SORT_OPTIONS.map(option => {
              const selected = sortBy === option.value;
              return (
                <Pressable
                  key={option.value}
                  accessibilityRole="radio"
                  accessibilityState={{ selected }}
                  onPress={() => {
                    setSortBy(option.value);
                    setSortVisible(false);
                  }}
                  className="min-h-12 flex-row items-center justify-between border-b border-border"
                >
                  <Text
                    className={`text-sm ${
                      selected ? 'font-bold text-primary' : 'text-text'
                    }`}
                  >
                    {option.label}
                  </Text>
                  {selected ? (
                    <CheckIcon color={colors.primary} size={18} />
                  ) : null}
                </Pressable>
              );
            })}
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  productCard: {
    width: '48.5%',
  },
});
