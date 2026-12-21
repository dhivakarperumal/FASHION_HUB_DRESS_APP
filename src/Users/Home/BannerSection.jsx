import React, { useEffect, useRef, useState } from 'react';
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import ShirtIcon from 'lucide-react-native/icons/shirt';
import api from '../../api';
import { getHomeImageUri } from './homeImages';
import { SkeletonBlock } from '../Components/Skeleton';
import {
  CACHE_KEYS,
  getCachedData,
  hasCachedData,
  setCachedData,
} from '../utils/screenCache';

const AUTO_SWIPE_INTERVAL_MS = 12000;
const CLONE_SNAP_DELAY_MS = 550;

export default function BannerSection({ onNavigate, refreshKey }) {
  const { width: screenWidth } = useWindowDimensions();
  const [containerWidth, setContainerWidth] = useState(0);
  const bannerWidth = containerWidth || Math.max(screenWidth - 32, 280);
  const bannerHeight = Math.min(430, Math.max(210, bannerWidth * 0.58));
  const bannerTrack = useRef(null);
  const activeIndexRef = useRef(0);
  const isInteractingRef = useRef(false);
  const autoTimerRef = useRef(null);
  const snapTimerRef = useRef(null);
  const [banners, setBanners] = useState(
    () => getCachedData(CACHE_KEYS.HOME_BANNERS_HERO) || [],
  );
  const [loading, setLoading] = useState(
    () => !hasCachedData(CACHE_KEYS.HOME_BANNERS_HERO),
  );
  const [error, setError] = useState('');
  const [failedImages, setFailedImages] = useState({});
  const [retryKey, setRetryKey] = useState(0);
  const hasMultipleBanners = banners.length > 1;
  const displayBanners = hasMultipleBanners ? [...banners, banners[0]] : banners;

  const clearTimers = () => {
    if (autoTimerRef.current) {
      clearTimeout(autoTimerRef.current);
      autoTimerRef.current = null;
    }
    if (snapTimerRef.current) {
      clearTimeout(snapTimerRef.current);
      snapTimerRef.current = null;
    }
  };

  useEffect(() => {
    const isInitialLoad = !refreshKey && !retryKey;
    if (isInitialLoad && hasCachedData(CACHE_KEYS.HOME_BANNERS_HERO)) {
      return undefined;
    }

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
          banner => banner?.active && banner?.type === 'hero',
        );
        setCachedData(CACHE_KEYS.HOME_BANNERS_HERO, availableBanners);
        if (active) {
          setBanners(availableBanners);
          setFailedImages({});
          activeIndexRef.current = 0;
          bannerTrack.current?.scrollTo({ x: 0, animated: false });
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
  }, [refreshKey, retryKey]);

  const scheduleNextSlideRef = useRef(null);

  useEffect(() => {
    const snapToStartIfCloned = () => {
      if (activeIndexRef.current >= banners.length) {
        activeIndexRef.current = 0;
        bannerTrack.current?.scrollTo({ x: 0, animated: false });
      }
    };

    const scheduleNextSlide = () => {
      if (autoTimerRef.current) {
        clearTimeout(autoTimerRef.current);
        autoTimerRef.current = null;
      }
      if (!hasMultipleBanners || bannerWidth <= 0) return;

      autoTimerRef.current = setTimeout(() => {
        if (isInteractingRef.current) {
          scheduleNextSlide();
          return;
        }

        const nextIndex = activeIndexRef.current + 1;
        activeIndexRef.current = nextIndex;
        bannerTrack.current?.scrollTo({
          x: nextIndex * bannerWidth,
          animated: true,
        });

        if (nextIndex >= banners.length) {
          if (snapTimerRef.current) clearTimeout(snapTimerRef.current);
          snapTimerRef.current = setTimeout(() => {
            snapTimerRef.current = null;
            snapToStartIfCloned();
          }, CLONE_SNAP_DELAY_MS);
        }

        scheduleNextSlide();
      }, AUTO_SWIPE_INTERVAL_MS);
    };

    scheduleNextSlideRef.current = scheduleNextSlide;

    if (!hasMultipleBanners || bannerWidth <= 0) {
      clearTimers();
      return undefined;
    }

    scheduleNextSlide();
    return () => {
      clearTimers();
      scheduleNextSlideRef.current = null;
    };
  }, [banners.length, bannerWidth, hasMultipleBanners]);

  const handleScrollBeginDrag = () => {
    isInteractingRef.current = true;
    clearTimers();
  };

  const handleScrollEnd = event => {
    if (snapTimerRef.current) {
      clearTimeout(snapTimerRef.current);
      snapTimerRef.current = null;
    }

    if (bannerWidth > 0 && banners.length > 0) {
      const physicalIndex = Math.round(
        event.nativeEvent.contentOffset.x / bannerWidth,
      );
      if (hasMultipleBanners && physicalIndex >= banners.length) {
        activeIndexRef.current = 0;
        bannerTrack.current?.scrollTo({ x: 0, animated: false });
      } else {
        activeIndexRef.current = Math.max(
          0,
          Math.min(physicalIndex, banners.length - 1),
        );
      }
    }

    isInteractingRef.current = false;
    scheduleNextSlideRef.current?.();
  };

  return (
    <View
      onLayout={event => setContainerWidth(event.nativeEvent.layout.width)}
      className="w-full"
    >
      {error && banners.length ? (
        <Text accessibilityRole="alert" className="mb-3 text-sm text-danger">
          {error}
        </Text>
      ) : null}
      {loading && !banners.length ? (
        <View
          accessibilityRole="progressbar"
          accessibilityLabel="Loading featured collections"
          style={{ width: bannerWidth, height: bannerHeight }}
          className="justify-end rounded-[20px] border-[3px] border-[#D8A940] bg-[#EADFE1] p-5"
        >
          <SkeletonBlock className="h-3 w-1/3 bg-[#D9C6CB]" />
          <SkeletonBlock className="mt-3 h-7 w-3/4 bg-[#D9C6CB]" />
          <SkeletonBlock className="mt-2 h-3 w-2/3 bg-[#D9C6CB]" />
          <SkeletonBlock className="mt-4 h-10 w-1/3 rounded-full bg-[#D9C6CB]" />
        </View>
      ) : error && !banners.length ? (
        <View className="rounded-xl border border-danger/20 bg-surface p-3">
          <Text accessibilityRole="alert" className="text-sm text-danger">
            {error}
          </Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => setRetryKey(current => current + 1)}
            className="mt-2 self-start"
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
            onScrollBeginDrag={handleScrollBeginDrag}
            onScrollEndDrag={handleScrollEnd}
            onMomentumScrollEnd={handleScrollEnd}
          >
            {displayBanners.map((banner, index) => {
              const sourceIndex = index % banners.length;
              const isDuplicate = index >= banners.length;
              const image = getHomeImageUri(banner.mobile_image || banner.image);
              const imageFailed = failedImages[sourceIndex];
              const hasImage = Boolean(image && !imageFailed);
              return (
                <View
                  key={`${banner.id ?? banner.title}-${index}`}
                  accessibilityElementsHidden={isDuplicate}
                  importantForAccessibility={
                    isDuplicate ? 'no-hide-descendants' : 'auto'
                  }
                  style={{ width: bannerWidth, height: bannerHeight }}
                  className="overflow-hidden rounded-[20px] border-[3px] border-[#D8A940] bg-[#4A0034] shadow-lg shadow-[#4A0034]/20"
                >
                  {hasImage ? (
                    <View accessibilityIgnoresInvertColors className="flex-1">
                      <Image
                        source={{ uri: image }}
                        resizeMode="cover"
                        style={styles.bannerImage}
                        onError={() => {
                          setFailedImages(current => ({
                            ...current,
                            [sourceIndex]: true,
                          }));
                        }}
                      />
                      <View
                        pointerEvents="none"
                        className="absolute inset-0 overflow-hidden rounded-[17px]"
                      >
                        <Svg
                          width="100%"
                          height="100%"
                          viewBox="0 0 100 100"
                          preserveAspectRatio="none"
                          style={StyleSheet.absoluteFill}
                        >
                          <Defs>
                            <LinearGradient
                              id={`heroScrim_${index}`}
                              x1="0%"
                              y1="0%"
                              x2="100%"
                              y2="0%"
                            >
                              <Stop offset="0%" stopColor="#4A0034" stopOpacity="0.58" />
                              <Stop offset="40%" stopColor="#4A0034" stopOpacity="0.38" />
                              <Stop offset="62%" stopColor="#4A0034" stopOpacity="0.1" />
                              <Stop offset="78%" stopColor="#4A0034" stopOpacity="0" />
                              <Stop offset="100%" stopColor="#4A0034" stopOpacity="0" />
                            </LinearGradient>
                          </Defs>
                          <Rect
                            x="0"
                            y="0"
                            width="100"
                            height="100"
                            fill={`url(#heroScrim_${index})`}
                          />
                        </Svg>
                      </View>
                      <BannerCopy banner={banner} onNavigate={onNavigate} />
                    </View>
                  ) : (
                    <View className="flex-1">
                      <BannerCopy banner={banner} onNavigate={onNavigate} />
                    </View>
                  )}
                </View>
              );
            })}
          </ScrollView>
        </>
      ) : null}
    </View>
  );
}
function BannerCopy({ banner, onNavigate }) {
  const { width } = useWindowDimensions();
  const title = String(banner.mobile_title || banner.title || '');
  const subtitle = banner.mobile_subtitle || banner.subtitle;
  const titleParts = title.split('&');

  return (
    <View
      className={`absolute bottom-0 left-[4%] top-0 w-3/5 justify-center py-1 ${
        width >= 640 ? 'w-[62%]' : ''
      }`}
    >
      {subtitle ? (
        <Text
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.75}
          className="text-[9px] font-bold uppercase tracking-[1.5px] text-[#FFE05C]"
        >
          {subtitle}
        </Text>
      ) : null}
      <View className="mt-1 flex-row items-center self-start">
        <View className="h-px w-16 bg-[#D8A940]" />
        <ShirtIcon color="#F6C744" size={15} />
        <View className="h-px w-16 bg-[#D8A940]" />
      </View>
      {title ? (
        <Text
          numberOfLines={2}
          className="mt-1 font-serif text-[26px] font-bold leading-[30px] text-[#FFF7E5] sm:text-[40px] sm:leading-[46px]"
        >
          {titleParts.length > 1 ? (
            <>
              {titleParts[0]}
              <Text className="text-[#F6B51B]"> &amp; </Text>
              {titleParts.slice(1).join('&')}
            </>
          ) : (
            title
          )}
        </Text>
      ) : null}
      <Pressable
        accessibilityRole="button"
        onPress={() => onNavigate('Shop')}
        className="mt-2 min-h-9 flex-row items-center self-start rounded-full border border-[#FFE06A] bg-[#E8A817] px-5 shadow-md"
      >
        <Text className="text-xs font-extrabold text-[#3D0029]">Shop Now</Text>
        <Text className="ml-3 text-base font-bold text-[#3D0029]">→</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  bannerImage: {
    ...StyleSheet.absoluteFillObject,
    width: '100%',
    height: '100%',
  },
});
