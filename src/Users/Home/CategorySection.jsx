import React, { useEffect, useState } from 'react';
import {
  Image,
  Pressable,
  ScrollView,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import api from '../../api';
import useAutoScrollCarousel from '../hooks/useAutoScrollCarousel';
import { getCategoryImage } from './homeImages';
import { SkeletonBlock } from '../Components/Skeleton';
import ShowcaseHeading from './ShowcaseHeading';
import {
  CACHE_KEYS,
  getCachedData,
  hasCachedData,
  setCachedData,
} from '../utils/screenCache';

const CARDS_PER_VIEW = 3;
const CARD_GAP = 12;
const AUTO_SCROLL_INTERVAL = 2500;
export default function CategorySection({ onNavigate, refreshKey }) {
  const { width: screenWidth } = useWindowDimensions();
  const [categories, setCategories] = useState(
    () => getCachedData(CACHE_KEYS.HOME_CATEGORIES) || [],
  );
  const [carouselWidth, setCarouselWidth] = useState(0);
  const [loading, setLoading] = useState(
    () => !hasCachedData(CACHE_KEYS.HOME_CATEGORIES),
  );
  const [error, setError] = useState('');
  const [retryKey, setRetryKey] = useState(0);
  const effectiveWidth =
    carouselWidth > 0 ? carouselWidth : Math.max(screenWidth * 0.92, 280);
  const cardWidth = Math.max(
    0,
    (effectiveWidth - CARD_GAP * (CARDS_PER_VIEW - 1)) / CARDS_PER_VIEW,
  );
  const carouselCategories =
    categories.length > CARDS_PER_VIEW
      ? [...categories, ...categories]
      : categories;

  useEffect(() => {
    const isInitialLoad = !refreshKey && !retryKey;
    if (isInitialLoad && hasCachedData(CACHE_KEYS.HOME_CATEGORIES)) {
      return undefined;
    }

    let active = true;

    const loadCategories = async () => {
      setLoading(true);
      setError('');
      try {
        const { data } = await api.get('/categories');
        if (!Array.isArray(data)) {
          throw new TypeError('The categories response must be an array.');
        }
        const availableCategories = data.filter(
          (category) =>
            category?.name &&
            String(category.status || 'Active').toLowerCase() === 'active',
        );
        setCachedData(CACHE_KEYS.HOME_CATEGORIES, availableCategories);
        if (active) setCategories(availableCategories);
      } catch (requestError) {
        if (active) {
          setError(requestError?.message || 'Could not load categories.');
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    loadCategories();
    return () => {
      active = false;
    };
  }, [refreshKey, retryKey]);

  const {
    scrollRef: carouselRef,
    onScrollBeginDrag,
    onScrollEnd,
  } = useAutoScrollCarousel(
    categories.length,
    CARDS_PER_VIEW,
    cardWidth > 0 ? cardWidth + CARD_GAP : 0,
    AUTO_SCROLL_INTERVAL,
  );

  return (
    <View className="mt-7">
      <ShowcaseHeading
        title="Shop by Category"
        subtitle="Find the perfect look for every style and occasion."
      />

      {error && categories.length ? (
        <Text accessibilityRole="alert" className="mb-3 text-sm text-danger">
          {error}
        </Text>
      ) : null}
      {loading && !categories.length ? (
        <View
          onLayout={event => setCarouselWidth(event.nativeEvent.layout.width)}
          accessibilityRole="progressbar"
          accessibilityLabel="Loading categories"
          className="w-full flex-row gap-3"
        >
          {Array.from({ length: CARDS_PER_VIEW }, (_, index) => (
            <View
              key={`category-skeleton-${index}`}
              className="min-w-0 flex-1 overflow-hidden rounded-2xl border border-secondary bg-surface"
            >
              <SkeletonBlock className="h-28 w-full rounded-none" />
              <SkeletonBlock className="mx-3 my-3 h-3" />
            </View>
          ))}
        </View>
      ) : error && !categories.length ? (
        <View className="rounded-2xl border border-danger/20 bg-surface p-4">
          <Text accessibilityRole="alert" className="text-sm text-danger">{error}</Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              setLoading(true);
              setError('');
              setRetryKey(current => current + 1);
            }}
            className="mt-3 self-start"
          >
            <Text className="text-sm font-bold text-primary">Try again</Text>
          </Pressable>
        </View>
      ) : categories.length ? (
        <View
          onLayout={event => {
            const nextWidth = Math.round(event.nativeEvent.layout.width);
            if (nextWidth > 0 && Math.abs(nextWidth - carouselWidth) > 1) {
              setCarouselWidth(nextWidth);
            }
          }}
          className="w-full"
        >
          <ScrollView
            ref={carouselRef}
            horizontal
            snapToInterval={cardWidth + CARD_GAP}
            decelerationRate="fast"
            contentContainerStyle={{ columnGap: CARD_GAP }}
            showsHorizontalScrollIndicator={false}
            onScrollBeginDrag={onScrollBeginDrag}
            onScrollEndDrag={onScrollEnd}
            onMomentumScrollEnd={onScrollEnd}
          >
            {carouselCategories.map((category, index) => (
              <CategoryCard
                key={`${category.id ?? category.name}-${index}`}
                category={category}
                width={cardWidth}
                isDuplicate={index >= categories.length}
                onPress={() => onNavigate('Shop', { category: category.name })}
              />
            ))}
          </ScrollView>
        </View>
      ) : (
        <View className="rounded-2xl bg-surface p-4">
          <Text className="text-sm text-muted">No active categories are available yet.</Text>
        </View>
      )}
    </View>
  );
}

function CategoryCard({ category, width, isDuplicate, onPress }) {
  const [imageFailed, setImageFailed] = useState(false);
  const imageUri = getCategoryImage(category);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Shop ${category.name}`}
      accessibilityElementsHidden={isDuplicate}
      importantForAccessibility={
        isDuplicate ? 'no-hide-descendants' : 'auto'
      }
      onPress={onPress}
      style={{ width }}
      className="overflow-hidden rounded-2xl border border-secondary bg-surface"
    >
      {imageUri && !imageFailed ? (
        <Image
          source={{ uri: imageUri }}
          className="h-28 w-full bg-[#F6ECEF]"
          resizeMode="cover"
          onError={() => setImageFailed(true)}
          accessible
          accessibilityLabel={category.name}
        />
      ) : (
        <View className="h-28 items-center justify-center bg-[#F6ECEF]">
          <Text className="text-xs font-semibold text-muted">Fashion Hub</Text>
        </View>
      )}
      <View className="min-h-10 justify-center border-t border-border px-2 py-2">
        <Text numberOfLines={1} className="text-center text-xs font-bold text-text">
          {category.name}
        </Text>
      </View>
    </Pressable>
  );
}
