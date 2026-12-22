import React, { useEffect, useState } from 'react';
import {
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import api from '../../api';
import { getHomeImageUri } from './homeImages';
import { SkeletonBlock } from '../Components/Skeleton';
import {
  CACHE_KEYS,
  getCachedData,
  hasCachedData,
  setCachedData,
} from '../utils/screenCache';

export default function OfferBanner({ onNavigate, refreshKey }) {
  const [banner, setBanner] = useState(
    () => getCachedData(CACHE_KEYS.HOME_BANNERS_OFFER) ?? null,
  );
  const [loading, setLoading] = useState(
    () => !hasCachedData(CACHE_KEYS.HOME_BANNERS_OFFER),
  );
  const [error, setError] = useState('');
  const [retryKey, setRetryKey] = useState(0);
  const [containerWidth, setContainerWidth] = useState(0);

  useEffect(() => {
    const isInitialLoad = !refreshKey && !retryKey;
    if (isInitialLoad && hasCachedData(CACHE_KEYS.HOME_BANNERS_OFFER)) {
      return undefined;
    }

    let active = true;
    setError('');

    api.get('/banners', { params: { type: 'offer' } })
      .then(({ data }) => {
        if (!Array.isArray(data)) {
          throw new TypeError('The offer banners response must be an array.');
        }
        const activeBanner = data.find(
          (item) => item?.active && item?.type === 'offer' && item?.image,
        );
        const resolved = activeBanner || null;
        setCachedData(CACHE_KEYS.HOME_BANNERS_OFFER, resolved);
        if (active) setBanner(resolved);
      })
      .catch((requestError) => {
        if (active) setError(requestError?.message || 'Could not load the special offer.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [refreshKey, retryKey]);

  if (loading && !banner) {
    return (
      <View
        accessibilityRole="progressbar"
        accessibilityLabel="Loading special offers"
        className="mt-7 h-36 justify-center rounded-[24px] bg-primary p-5"
      >
        <SkeletonBlock className="h-3 w-1/3 bg-primary-light" />
        <SkeletonBlock className="mt-3 h-6 w-3/4 bg-primary-light" />
        <SkeletonBlock className="mt-2 h-3 w-2/3 bg-primary-light" />
        <SkeletonBlock className="mt-4 h-8 w-1/3 rounded-full bg-primary-light" />
      </View>
    );
  }

  if (error && !banner) {
    return (
      <View className="mt-7 rounded-2xl border border-danger/20 bg-surface p-4">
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
    );
  }

  if (!banner) return null;

  const image = getHomeImageUri(banner.mobile_image || banner.image);
  const offerImageWidth = 176 * (1920 / 308);
  const offerImageLeft = containerWidth > 0
    ? -(offerImageWidth - containerWidth) + 56
    : 0;
  return (
    <>
      {error ? (
        <Text accessibilityRole="alert" className="mt-3 text-sm text-danger">
          {error}
        </Text>
      ) : null}
      <View
        onLayout={(event) => {
          const nextWidth = Math.round(event.nativeEvent.layout.width);
          if (nextWidth > 0 && Math.abs(nextWidth - containerWidth) > 1) {
            setContainerWidth(nextWidth);
          }
        }}
        className="mt-7 h-44 overflow-hidden rounded-[24px] border-2 border-secondary bg-primary"
      >
        <View accessibilityIgnoresInvertColors className="flex-1">
          <Image
            source={{ uri: image }}
            resizeMode="stretch"
            style={[
              styles.offerImage,
              {
                width: offerImageWidth,
                left: offerImageLeft,
              },
            ]}
          />
          <OfferCopy banner={banner} onNavigate={onNavigate} />
        </View>
      </View>
    </>
  );
}

function OfferCopy({ banner, onNavigate }) {
  return (
    <View className="flex-1 justify-center px-5 py-4">
      {!!banner.subtitle && (
        <Text numberOfLines={1} className="text-xs font-bold uppercase tracking-widest text-secondary-light">
          {banner.subtitle}
        </Text>
      )}
      <Text numberOfLines={2} className="mt-1 text-2xl font-extrabold text-surface">
        {banner.title || 'A special offer for you'}
      </Text>
      {!!banner.description && (
        <Text numberOfLines={2} className="mt-1 text-xs leading-5 text-surface">
          {banner.description}
        </Text>
      )}
      <Pressable
        accessibilityRole="button"
        onPress={() => onNavigate('Shop')}
        className="mt-3 min-h-9 flex-row items-center self-start rounded-full bg-secondary px-4"
      >
        <Text className="text-xs font-bold text-text">Shop now</Text>
        <Text className="ml-2 text-sm font-bold text-text">→</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  offerImage: {
    position: 'absolute',
    top: 0,
    height: 176,
    borderTopRightRadius: 24,
  },
});
