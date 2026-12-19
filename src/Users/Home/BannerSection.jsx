import React, { useEffect, useRef, useState } from 'react';
import {
  ImageBackground,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import api from '../../api';
import { getHomeImageUri } from './homeImages';
import { SkeletonBlock } from '../Components/Skeleton';

export default function BannerSection({ onNavigate }) {
  const { width: screenWidth } = useWindowDimensions();
  const bannerWidth = Math.max(screenWidth - 32, 280);
  const bannerHeight = Math.min(290, Math.max(210, bannerWidth * 0.62));
  const bannerTrack = useRef(null);
  const [banners, setBanners] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const [failedImages, setFailedImages] = useState({});
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    let active = true;

    const loadBanners = async () => {
      setLoading(true);
      setError('');
      try {
        const { data } = await api.get('/banners', { params: { type: 'hero' } });
        if (!Array.isArray(data)) {
          throw new TypeError('The banners response must be an array.');
        }
        const availableBanners = data.filter(
          (banner) => banner?.active && banner?.image && banner?.type === 'hero',
        );
        if (active) {
          setBanners(availableBanners);
          setActiveIndex(0);
          setFailedImages({});
        }
      } catch (requestError) {
        if (active) {
          setError(requestError?.message || 'Could not load featured banners.');
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    loadBanners();
    return () => {
      active = false;
    };
  }, [retryKey]);

  const showBanner = (index) => {
    setActiveIndex(index);
    bannerTrack.current?.scrollTo({ x: index * bannerWidth, animated: true });
  };

  return (
    <View>
      {loading ? (
        <View
          accessibilityRole="progressbar"
          accessibilityLabel="Loading featured collections"
          className="h-[210px] justify-end rounded-[24px] bg-[#EADFE1] p-5"
        >
          <SkeletonBlock className="h-3 w-1/3 bg-[#D9C6CB]" />
          <SkeletonBlock className="mt-3 h-7 w-3/4 bg-[#D9C6CB]" />
          <SkeletonBlock className="mt-2 h-3 w-2/3 bg-[#D9C6CB]" />
          <SkeletonBlock className="mt-4 h-10 w-1/3 rounded-full bg-[#D9C6CB]" />
        </View>
      ) : error ? (
        <View className="rounded-[24px] border border-danger/20 bg-surface p-5">
          <Text accessibilityRole="alert" className="text-sm text-danger">{error}</Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => setRetryKey((current) => current + 1)}
            className="mt-3 self-start"
          >
            <Text className="text-sm font-bold text-primary">Try again</Text>
          </Pressable>
        </View>
      ) : banners.length ? (
        <>
          <ScrollView
            ref={bannerTrack}
            horizontal
            pagingEnabled
            snapToInterval={bannerWidth}
            decelerationRate="fast"
            showsHorizontalScrollIndicator={false}
            onMomentumScrollEnd={(event) => {
              const nextIndex = Math.round(
                event.nativeEvent.contentOffset.x / bannerWidth,
              );
              setActiveIndex(nextIndex);
            }}
          >
            {banners.map((banner, index) => {
              const image = getHomeImageUri(banner.mobile_image || banner.image);
              const imageFailed = failedImages[index];
              return (
                <View
                  key={banner.id ?? `${banner.title}-${index}`}
                  style={[styles.banner, { width: bannerWidth, height: bannerHeight }]}
                >
                  {image && !imageFailed ? (
                    <ImageBackground
                      source={{ uri: image }}
                      resizeMode="cover"
                      imageStyle={styles.bannerImage}
                      style={styles.bannerContent}
                      onError={() =>
                        setFailedImages((current) => ({ ...current, [index]: true }))
                      }
                    >
                      <View className="absolute inset-0 rounded-[24px] bg-black/40" />
                      <BannerCopy banner={banner} onNavigate={onNavigate} />
                    </ImageBackground>
                  ) : (
                    <View className="flex-1 justify-end rounded-[24px] bg-primary p-5">
                      <BannerCopy banner={banner} onNavigate={onNavigate} />
                    </View>
                  )}
                </View>
              );
            })}
          </ScrollView>
          {banners.length > 1 ? (
            <View className="mt-3 flex-row justify-center gap-2">
              {banners.map((banner, index) => (
                <Pressable
                  key={banner.id ?? `banner-dot-${index}`}
                  accessibilityRole="button"
                  accessibilityLabel={`Show featured banner ${index + 1}`}
                  accessibilityState={{ selected: activeIndex === index }}
                  onPress={() => showBanner(index)}
                  className={`h-2 rounded-full ${
                    activeIndex === index ? 'w-6 bg-primary' : 'w-2 bg-border'
                  }`}
                />
              ))}
            </View>
          ) : null}
        </>
      ) : (
        <View className="min-h-32 justify-center rounded-[24px] bg-primary px-5 py-6">
          <Text className="text-xs font-semibold uppercase tracking-[1.5px] text-secondary-light">
            Fashion Hub &amp; Dress Studio
          </Text>
          <Text className="mt-2 text-xl font-extrabold text-surface">
            Explore the latest styles
          </Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => onNavigate('Shop')}
            className="mt-4 self-start rounded-full bg-secondary px-4 py-2.5"
          >
            <Text className="text-xs font-bold text-text">Shop collection</Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

function BannerCopy({ banner, onNavigate }) {
  return (
    <View className="flex-1 justify-end p-5">
      {banner.subtitle ? (
        <Text numberOfLines={1} className="text-xs font-semibold uppercase tracking-widest text-secondary-light">
          {banner.subtitle}
        </Text>
      ) : null}
      <Text numberOfLines={2} className="mt-2 text-2xl font-extrabold text-surface">
        {banner.title || 'Step into your style'}
      </Text>
      {banner.description ? (
        <Text numberOfLines={2} className="mt-2 text-xs leading-5 text-surface">
          {banner.description}
        </Text>
      ) : null}
      <Pressable
        accessibilityRole="button"
        onPress={() => onNavigate('Shop')}
        className="mt-4 min-h-10 flex-row items-center self-start rounded-full bg-secondary px-4"
      >
        <Text className="text-xs font-bold text-text">Shop now</Text>
        <Text className="ml-2 text-sm font-bold text-text">→</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    overflow: 'hidden',
    borderRadius: 24,
  },
  bannerImage: {
    borderRadius: 24,
  },
  bannerContent: {
    flex: 1,
  },
});
