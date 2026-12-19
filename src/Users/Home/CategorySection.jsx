import React, { useEffect, useRef, useState } from 'react';
import {
  Image,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import api from '../../api';
import { getCategoryImage } from './homeImages';
import { SkeletonBlock } from '../Components/Skeleton';

const CARDS_PER_VIEW = 3;
const CARD_GAP = 12;
const AUTO_SCROLL_INTERVAL = 3500;

export default function CategorySection({ onNavigate }) {
  const [categories, setCategories] = useState([]);
  const [carouselWidth, setCarouselWidth] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [retryKey, setRetryKey] = useState(0);
  const carouselRef = useRef(null);
  const firstVisibleIndex = useRef(0);
  const isInteracting = useRef(false);
  const cardWidth = Math.max(
    0,
    (carouselWidth - CARD_GAP * (CARDS_PER_VIEW - 1)) / CARDS_PER_VIEW,
  );
  const carouselCategories =
    categories.length > CARDS_PER_VIEW
      ? [...categories, ...categories]
      : categories;

  useEffect(() => {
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
  }, [retryKey]);

  useEffect(() => {
    if (categories.length <= CARDS_PER_VIEW || cardWidth === 0) return undefined;

    const interval = setInterval(() => {
      if (isInteracting.current) return;

      const nextIndex =
        firstVisibleIndex.current >= categories.length
          ? 0
          : firstVisibleIndex.current + 1;
      firstVisibleIndex.current = nextIndex;
      carouselRef.current?.scrollTo({
        x: nextIndex * (cardWidth + CARD_GAP),
        animated: nextIndex !== 0,
      });
    }, AUTO_SCROLL_INTERVAL);

    return () => clearInterval(interval);
  }, [cardWidth, categories.length]);

  const finishManualScroll = event => {
    const itemStep = cardWidth + CARD_GAP;
    if (itemStep > 0) {
      const physicalIndex = Math.round(
        event.nativeEvent.contentOffset.x / itemStep,
      );
      const logicalIndex =
        categories.length > CARDS_PER_VIEW &&
        physicalIndex >= categories.length
          ? physicalIndex - categories.length
          : physicalIndex;
      firstVisibleIndex.current = Math.max(0, logicalIndex);
      if (logicalIndex !== physicalIndex) {
        carouselRef.current?.scrollTo({
          x: logicalIndex * itemStep,
          animated: false,
        });
      }
    }
    isInteracting.current = false;
  };

  return (
    <View className="mt-7">
      <View className="mb-4">
        <Text className="text-xl font-extrabold text-primary">Shop by category</Text>
        <Text className="mt-1 text-xs text-muted">
          Find the perfect look for every style and occasion.
        </Text>
      </View>

      {loading ? (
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
      ) : error ? (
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
          onLayout={event => setCarouselWidth(event.nativeEvent.layout.width)}
          className="w-full"
        >
          <ScrollView
            ref={carouselRef}
            horizontal
            contentContainerStyle={{ columnGap: CARD_GAP }}
            showsHorizontalScrollIndicator={false}
            onScrollBeginDrag={() => {
              isInteracting.current = true;
            }}
            onScrollEndDrag={finishManualScroll}
            onMomentumScrollEnd={finishManualScroll}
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
