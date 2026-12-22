import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import api from '../../api';
import useProducts from '../hooks/useProducts';
import {
  CACHE_KEYS,
  getCachedData,
  hasCachedData,
  setCachedData,
} from '../utils/screenCache';
import { ProductGridSkeleton } from '../Components/Skeleton';
import BannerSection from './BannerSection';
import CategorySection from './CategorySection';
import FeaturedStyles from './FeaturedStyles';
import GenderShowcase from './GenderShowcase';
import HomeReviews from './HomeReviews';
import KidsProducts from './KidsProducts';
import MenProducts from './MenProducts';
import NewArrivals from './NewArrivals';
import OfferBanner from './OfferBanner';
import TrendingStyles from './TrendingStyles';
import WomenProducts from './WomenProducts';

const DEFAULT_HOME_SECTIONS = [
  { id: 'featured-styles', visible: true, position: 1 },
  { id: 'men-products', visible: true, position: 2 },
  { id: 'women-products', visible: true, position: 3 },
  { id: 'kids-products', visible: true, position: 4 },
  { id: 'trending-styles', visible: true, position: 5 },
  { id: 'new-arrivals', visible: true, position: 6 },
];

const PRODUCT_SECTION_COMPONENTS = {
  'featured-styles': FeaturedStyles,
  'men-products': MenProducts,
  'women-products': WomenProducts,
  'kids-products': KidsProducts,
  'trending-styles': TrendingStyles,
  'new-arrivals': NewArrivals,
};

function matchesGender(productGender, genderFilter) {
  const gender = String(productGender || '').trim().toLowerCase();
  const filter = String(genderFilter || '').trim().toLowerCase();
  return filter === 'kids'
    ? ['kids', 'girls', 'boys'].includes(gender)
    : gender === filter;
}

export default function Home({
  onNavigate,
  onAddToCart,
  onBuyNow,
  onOpenProduct,
  onToggleWishlist,
  wishlistIds,
  pendingWishlistIds,
  addingCartIds,
}) {
  const { products, isLoading, error, retry } = useProducts();
  const [homeSections, setHomeSections] = useState(
    () => getCachedData(CACHE_KEYS.HOME_SECTIONS) || DEFAULT_HOME_SECTIONS,
  );
  const [refreshing, setRefreshing] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    if (hasCachedData(CACHE_KEYS.HOME_SECTIONS)) {
      return undefined;
    }

    let active = true;

    api.get('/home-section-settings')
      .then(({ data }) => {
        if (!Array.isArray(data)) {
          throw new TypeError('The homepage sections response must be an array.');
        }
        setCachedData(CACHE_KEYS.HOME_SECTIONS, data);
        if (active) setHomeSections(data);
      })
      .catch((requestError) => {
        if (__DEV__) {
          console.warn('[Home] Could not load section settings; using defaults:', requestError);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  const refreshHome = async () => {
    setRefreshing(true);
    setRefreshKey(current => current + 1);
    try {
      const [, { data }] = await Promise.all([
        retry(),
        api.get('/home-section-settings'),
      ]);
      if (!Array.isArray(data)) {
        throw new TypeError('The homepage sections response must be an array.');
      }
      setCachedData(CACHE_KEYS.HOME_SECTIONS, data);
      setHomeSections(data);
    } catch (requestError) {
      if (__DEV__) {
        console.warn('[Home] Could not refresh section settings:', requestError);
      }
    } finally {
      setRefreshing(false);
    }
  };

  const trendingProducts = useMemo(
    () => [...products]
      .sort((first, second) => {
        const ratingDifference = (Number(second.rating) || 0) - (Number(first.rating) || 0);
        if (ratingDifference !== 0) return ratingDifference;
        return new Date(second.created_at || 0) - new Date(first.created_at || 0);
      })
      .slice(0, 12),
    [products],
  );
  const availableProductSections = {
    'featured-styles': products.slice(0, 12),
    'men-products': products.filter((product) => matchesGender(product.gender, 'Men')).slice(0, 12),
    'women-products': products.filter((product) => matchesGender(product.gender, 'Women')).slice(0, 12),
    'kids-products': products.filter((product) => matchesGender(product.gender, 'Kids')).slice(0, 12),
    'trending-styles': trendingProducts,
    'new-arrivals': products.slice(0, 12),
  };
  const visibleProductSections = [...homeSections]
    .sort((first, second) => (Number(first.position) || 0) - (Number(second.position) || 0))
    .filter((section) => (
      section.visible &&
      PRODUCT_SECTION_COMPONENTS[section.id] &&
      availableProductSections[section.id]?.length
    ));

  const productContent = [];
  visibleProductSections.forEach((section, index) => {
    const Section = PRODUCT_SECTION_COMPONENTS[section.id];
    productContent.push(
      <Section
        key={section.id}
        refreshKey={refreshKey}
        products={availableProductSections[section.id]}
        onNavigate={onNavigate}
        onAddToCart={onAddToCart}
        onBuyNow={onBuyNow}
        onOpenProduct={onOpenProduct}
        onToggleWishlist={onToggleWishlist}
        wishlistIds={wishlistIds}
        pendingWishlistIds={pendingWishlistIds}
        addingCartIds={addingCartIds}
      />,
    );

    const displayedCount = index + 1;
    const isLastSection = displayedCount === visibleProductSections.length;
    if (displayedCount === 2 || (isLastSection && displayedCount < 2)) {
      productContent.push(
        <OfferBanner
          key="offer-banner"
          onNavigate={onNavigate}
          refreshKey={refreshKey}
        />,
      );
    }
    if (displayedCount === 4 || (isLastSection && displayedCount < 4)) {
      productContent.push(<GenderShowcase key="gender-showcase" onNavigate={onNavigate} />);
    }
  });

  if (!visibleProductSections.length) {
    productContent.push(
      <OfferBanner key="offer-banner" onNavigate={onNavigate} refreshKey={refreshKey} />,
      <GenderShowcase key="gender-showcase" onNavigate={onNavigate} />,
    );
  }

  return (
    <ScrollView
      className="flex-1"
      contentContainerClassName="pb-36 pt-5"
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={refreshHome} />
      }
    >
      <BannerSection onNavigate={onNavigate} refreshKey={refreshKey} />
      <CategorySection onNavigate={onNavigate} refreshKey={refreshKey} />
      {error && products.length ? (
        <Text accessibilityRole="alert" className="mt-4 text-sm text-danger">
          {error}
        </Text>
      ) : null}
      {isLoading && !products.length ? (
        <View className="mt-7">
          <ProductGridSkeleton />
        </View>
      ) : error && !products.length ? (
        <View className="mt-7 rounded-2xl border border-danger/20 bg-surface p-5">
          <Text accessibilityRole="alert" className="text-sm text-danger">{error}</Text>
          <Pressable accessibilityRole="button" onPress={retry} className="mt-3 self-start">
            <Text className="text-sm font-bold text-primary">Try again</Text>
          </Pressable>
        </View>
      ) : products.length === 0 ? (
        <View className="mt-7 rounded-2xl bg-surface p-5">
          <Text className="text-sm text-muted">No active products are available right now.</Text>
        </View>
      ) : (
        productContent
      )}
      {(isLoading && !products.length) || (error && !products.length) || products.length === 0 ? (
        <OfferBanner onNavigate={onNavigate} refreshKey={refreshKey} />
      ) : null}
      <HomeReviews refreshKey={refreshKey} />
    </ScrollView>
  );
}
