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
import ShirtIcon from 'lucide-react-native/icons/shirt';
import api from '../../api';
import { getHomeImageUri } from './homeImages';
import { SkeletonBlock } from '../Components/Skeleton';

export default function BannerSection({ onNavigate }) {
  const { width: screenWidth } = useWindowDimensions();
  const [containerWidth, setContainerWidth] = useState(0);
  const bannerWidth = containerWidth || Math.max(screenWidth - 32, 280);
  const bannerHeight = Math.min(430, Math.max(210, bannerWidth * 0.58));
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
          banner => banner?.active && banner?.type === 'hero',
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
    <View
      onLayout={event => setContainerWidth(event.nativeEvent.layout.width)}
      className="w-full"
    >
      {loading ? (
        <View
          accessibilityRole="progressbar"
          accessibilityLabel="Loading featured collections"
          style={{ width: bannerWidth, height: bannerHeight }}
          className="justify-end rounded-[36px] border-[3px] border-[#D8A940] bg-[#EADFE1] p-5"
        >
          <SkeletonBlock className="h-3 w-1/3 bg-[#D9C6CB]" />
          <SkeletonBlock className="mt-3 h-7 w-3/4 bg-[#D9C6CB]" />
          <SkeletonBlock className="mt-2 h-3 w-2/3 bg-[#D9C6CB]" />
          <SkeletonBlock className="mt-4 h-10 w-1/3 rounded-full bg-[#D9C6CB]" />
        </View>
      ) : error ? (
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
              const hasImage = Boolean(image && !imageFailed);
              return (
                <View
                  key={banner.id ?? `${banner.title}-${index}`}
                  style={[styles.banner, { width: bannerWidth, height: bannerHeight }]}
                >
                  {hasImage ? (
                    <ImageBackground
                      source={{ uri: image }}
                      resizeMode="cover"
                      imageStyle={styles.bannerImage}
                      style={styles.bannerContent}
                      onError={() => {
                        setFailedImages(current => ({ ...current, [index]: true }));
                      }}
                    >
                      <View
                        pointerEvents="none"
                        style={StyleSheet.absoluteFillObject}
                        className="rounded-[33px] bg-[#4A0034]/35"
                      />
                      <BannerCopy banner={banner} onNavigate={onNavigate} />
                    </ImageBackground>
                  ) : (
                    <View style={styles.bannerContent}>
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
                  className={`rounded-full ${
                    activeIndex === index
                      ? 'h-2.5 w-9 bg-[#D79A00]'
                      : 'h-2.5 w-2.5 bg-[#DFC3C5]'
                  }`}
                />
              ))}
            </View>
          ) : null}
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
      style={[
        styles.bannerCopy,
        width >= 640 ? styles.wideBannerCopy : null,
      ]}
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
  banner: {
    overflow: 'hidden',
    borderRadius: 36,
    borderWidth: 3,
    borderColor: '#D8A940',
    backgroundColor: '#4A0034',
    shadowColor: '#4A0034',
    shadowOffset: { width: 0, height: 7 },
    shadowOpacity: 0.2,
    shadowRadius: 10,
    elevation: 5,
  },
  bannerImage: {
    borderRadius: 33,
  },
  bannerContent: {
    flex: 1,
  },
  bannerCopy: {
    position: 'absolute',
    left: '4%',
    top: 0,
    bottom: 0,
    width: '60%',
    justifyContent: 'center',
    paddingVertical: 4,
  },
  wideBannerCopy: {
    width: '62%',
  },
});
