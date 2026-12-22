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
import { getHomeImageUri } from './homeImages';
import { SkeletonBlock } from '../Components/Skeleton';
import ShowcaseHeading from './ShowcaseHeading';
import {
  CACHE_KEYS,
  getCachedData,
  hasCachedData,
  setCachedData,
} from '../utils/screenCache';

export default function HomeReviews({ refreshKey }) {
  const { width: screenWidth } = useWindowDimensions();
  const [carouselWidth, setCarouselWidth] = useState(0);
  const [reviews, setReviews] = useState(
    () => getCachedData(CACHE_KEYS.HOME_REVIEWS) || [],
  );
  const [loading, setLoading] = useState(
    () => !hasCachedData(CACHE_KEYS.HOME_REVIEWS),
  );
  const [error, setError] = useState('');
  const [retryKey, setRetryKey] = useState(0);
  const cardWidth = carouselWidth > 0 ? carouselWidth : screenWidth;
  const cardGap = 12;

  useEffect(() => {
    const isInitialLoad = !refreshKey && !retryKey;
    if (isInitialLoad && hasCachedData(CACHE_KEYS.HOME_REVIEWS)) {
      return undefined;
    }

    let active = true;
    setError('');

    api.get('/reviews')
      .then(({ data }) => {
        if (!Array.isArray(data)) {
          throw new TypeError('The customer reviews response must be an array.');
        }
        const published = data
          .filter((review) => review.status === 'Published')
          .slice(0, 9);
        setCachedData(CACHE_KEYS.HOME_REVIEWS, published);
        if (active) {
          setReviews(published);
        }
      })
      .catch((requestError) => {
        if (active) {
          setError(requestError?.message || 'Customer reviews are unavailable right now.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [refreshKey, retryKey]);

  return (
    <View className="mt-8 border-t border-secondary/30 pt-6">
      <ShowcaseHeading
        title="What Our Customers Say"
        compact
      />
      {loading && !reviews.length ? (
        <View
          accessibilityRole="progressbar"
          accessibilityLabel="Loading customer stories"
          className="flex-row gap-3"
        >
          <SkeletonBlock className="h-28 w-72 rounded-2xl" />
          <SkeletonBlock className="h-28 w-72 rounded-2xl" />
        </View>
      ) : error && !reviews.length ? (
        <View className="rounded-2xl border border-danger/20 bg-surface p-4">
          <Text accessibilityRole="alert" className="text-sm text-danger">{error}</Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              setLoading(true);
              setError('');
              setRetryKey((current) => current + 1);
            }}
            className="mt-3 self-start"
          >
            <Text className="text-sm font-bold text-primary">Try again</Text>
          </Pressable>
        </View>
      ) : reviews.length ? (
        <>
          {error ? (
            <Text accessibilityRole="alert" className="mb-3 text-sm text-danger">
              {error}
            </Text>
          ) : null}
          <View
            onLayout={(event) => {
              const nextWidth = Math.round(event.nativeEvent.layout.width);
              if (nextWidth > 0 && Math.abs(nextWidth - carouselWidth) > 1) {
                setCarouselWidth(nextWidth);
              }
            }}
          >
            <ScrollView
              horizontal
              pagingEnabled
              snapToInterval={cardWidth + cardGap}
              decelerationRate="fast"
              contentContainerStyle={{ columnGap: cardGap }}
              showsHorizontalScrollIndicator={false}
            >
              {reviews.map((review, index) => (
                <ReviewCard
                  key={review.id ?? `review-${index}`}
                  review={review}
                  width={cardWidth}
                />
              ))}
            </ScrollView>
          </View>
        </>
      ) : (
        <View className="items-center rounded-2xl bg-surface px-5 py-6">
          <Text className="text-sm font-bold text-primary">Your story could be next</Text>
        </View>
      )}
    </View>
  );
}

function ReviewCard({ review, width }) {
  const reviewer = String(review.user_name || '').trim() || 'Customer';
  const rating = Math.min(5, Math.max(0, Number(review.rating) || 0));
  const image = getHomeImageUri(review.review_image);

  return (
    <View
      style={{ width }}
      className="min-h-32 flex-row items-center rounded-2xl border border-secondary/50 bg-surface p-3"
    >
      {image ? (
        <Image
          source={{ uri: image }}
          className="h-[68px] w-[68px] rounded-full bg-background"
          resizeMode="cover"
          accessible={false}
        />
      ) : (
        <View className="h-[68px] w-[68px] items-center justify-center rounded-full bg-primary">
          <Text className="text-xl font-bold text-surface">{reviewer.charAt(0).toUpperCase()}</Text>
        </View>
      )}
      <View className="ml-3 flex-1">
        <Text numberOfLines={1} className="text-sm font-extrabold text-text">{reviewer}</Text>
        <Text accessibilityLabel={`${rating} out of 5 stars`} className="mt-1 text-xs text-secondary">
          {'★'.repeat(rating)}{'☆'.repeat(5 - rating)}
        </Text>
        <Text numberOfLines={3} className="mt-1 text-xs leading-4 text-muted">
          {review.comment ? `“${review.comment}”` : 'A wonderful shopping experience!'}
        </Text>
      </View>
    </View>
  );
}
