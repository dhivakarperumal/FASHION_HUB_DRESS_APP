import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Image,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import ArrowRightIcon from 'lucide-react-native/icons/arrow-right';

const SERIF_FONT = Platform.select({ ios: 'Georgia', android: 'serif' });

const SLIDES = [
  {
    key: 'mens',
    image: require('./1.png'),
    label: 'Men’s collection',
    title: 'Make every moment count.',
    subtitle: 'Royal sherwanis, tailored kurtas & festive classics crafted to stand out.',
    aspectRatio: 1536 / 1024,
    focusY: 0.34,
  },
  {
    key: 'womens',
    image: require('./2.png'),
    label: 'Women’s collection',
    title: 'Celebrate your style.',
    subtitle: 'Embroidered anarkalis, silk weaves & timeless occasion wear.',
    aspectRatio: 1846 / 852,
    focusY: 0.34,
  },
  {
    key: 'kids',
    image: require('./3.png'),
    label: 'Kids’ collection',
    title: 'Little looks. Big moments.',
    subtitle: 'Charming ethnic & party outfits designed for joyful celebrations.',
    aspectRatio: 1536 / 1024,
    focusY: 0.36,
  },
];

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

function getSlideIndexFromOffset(offsetX, pageWidth) {
  if (!pageWidth || pageWidth <= 0 || !Number.isFinite(offsetX)) {
    return 0;
  }
  return clamp(Math.round(offsetX / pageWidth), 0, SLIDES.length - 1);
}

function BrandCrest() {
  return (
    <View style={styles.crestFrame} pointerEvents="none">
      <Svg width={34} height={34} viewBox="0 0 34 34">
        <Defs>
          <LinearGradient id="fhWelcomeCrestBg" x1="0%" y1="0%" x2="100%" y2="100%">
            <Stop offset="0%" stopColor="#8F1876" />
            <Stop offset="50%" stopColor="#58044B" />
            <Stop offset="100%" stopColor="#2F002C" />
          </LinearGradient>
          <LinearGradient id="fhWelcomeCrestGold" x1="0%" y1="0%" x2="100%" y2="100%">
            <Stop offset="0%" stopColor="#FFF6CE" />
            <Stop offset="30%" stopColor="#D49A3E" />
            <Stop offset="62%" stopColor="#FFF0B4" />
            <Stop offset="100%" stopColor="#C4862C" />
          </LinearGradient>
        </Defs>
        <Rect
          x="1"
          y="1"
          width="32"
          height="32"
          rx="9"
          fill="url(#fhWelcomeCrestBg)"
          stroke="url(#fhWelcomeCrestGold)"
          strokeWidth="1.4"
        />
        <Path
          d="M15.4 10.6 C15.4 8.9 16.9 8.0 18.0 8.6 C19.0 9.1 19.2 10.5 18.2 11.4 L17.0 12.4 L17.0 13.7"
          fill="none"
          stroke="url(#fhWelcomeCrestGold)"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <Path
          d="M17.0 13.6 C14.3 15.1 9.5 17.8 6.8 20.0 C6.2 20.5 6.6 21.4 7.4 21.0 C10.4 19.1 14.3 16.7 17.0 15.2 C19.7 16.7 23.6 19.1 26.6 21.0 C27.4 21.4 27.8 20.5 27.2 20.0 C24.5 17.8 19.7 15.1 17.0 13.6 Z"
          fill="url(#fhWelcomeCrestGold)"
        />
        <Path
          d="M17.0 24.4 L18.2 25.9 L17.0 27.4 L15.8 25.9 Z"
          fill="url(#fhWelcomeCrestGold)"
          opacity="0.92"
        />
        <Path
          d="M11.6 25.9 L14.4 25.9 M19.6 25.9 L22.4 25.9"
          stroke="url(#fhWelcomeCrestGold)"
          strokeWidth="1"
          strokeLinecap="round"
          opacity="0.72"
        />
      </Svg>
    </View>
  );
}

function TopScrim({ width, height }) {
  return (
    <View style={[styles.topScrim, { width, height }]} pointerEvents="none">
      <Svg width={width} height={height} viewBox="0 0 100 100" preserveAspectRatio="none">
        <Defs>
          <LinearGradient id="fhWelcomeTopFade" x1="0%" y1="0%" x2="0%" y2="100%">
            <Stop offset="0%" stopColor="#1B0018" stopOpacity="0.62" />
            <Stop offset="55%" stopColor="#1B0018" stopOpacity="0.26" />
            <Stop offset="100%" stopColor="#1B0018" stopOpacity="0" />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="100" height="100" fill="url(#fhWelcomeTopFade)" />
      </Svg>
    </View>
  );
}

function VelvetWaveTop({ width, height }) {
  return (
    <View style={[styles.waveWrap, { width, height }]} pointerEvents="none">
      <Svg width={width} height={height} viewBox="0 0 390 48" preserveAspectRatio="none">
        <Defs>
          <LinearGradient id="fhWelcomeWaveFill" x1="0%" y1="0%" x2="0%" y2="100%">
            <Stop offset="0%" stopColor="#4A0440" />
            <Stop offset="62%" stopColor="#31002C" />
            <Stop offset="100%" stopColor="#240021" />
          </LinearGradient>
          <LinearGradient id="fhWelcomeGoldCurve" x1="0%" y1="0%" x2="100%" y2="0%">
            <Stop offset="0%" stopColor="#C88E38" />
            <Stop offset="24%" stopColor="#FFF3BE" />
            <Stop offset="52%" stopColor="#DFAA4D" />
            <Stop offset="78%" stopColor="#FFF2BC" />
            <Stop offset="100%" stopColor="#B87922" />
          </LinearGradient>
        </Defs>
        <Path
          d="M-2 30 Q105 2 215 20 T392 12 L392 50 L-2 50 Z"
          fill="url(#fhWelcomeWaveFill)"
        />
        <Path
          d="M-2 30 Q105 2 215 20 T392 12"
          fill="none"
          stroke="url(#fhWelcomeGoldCurve)"
          strokeWidth="2.8"
        />
        <Path
          d="M-2 35.5 Q105 8 215 25.5 T392 18"
          fill="none"
          stroke="#F4DDA7"
          strokeOpacity="0.34"
          strokeWidth="1"
        />
      </Svg>
    </View>
  );
}

export default function WelcomeScreen({ onGetStarted }) {
  const { width: rawWidth, height: rawHeight } = useWindowDimensions();
  const width = Math.max(Math.round(rawWidth), 1);
  const height = Math.max(Math.round(rawHeight), 1);
  const insets = useSafeAreaInsets();

  const isCompact = height < 700 || width < 370;
  const horizontalPadding = isCompact ? 20 : 24;
  const bottomInset = Math.max(insets.bottom, isCompact ? 12 : 16);
  const waveHeight = isCompact ? 32 : 40;
  const primaryButtonHeight = isCompact ? 48 : 52;
  const buttonGap = isCompact ? 10 : 12;
  const primaryButtonMarginBottom = isCompact ? 12 : 18;
  const panelPaddingBottom = bottomInset + (isCompact ? 10 : 12);

  const baseFooterEstimate =
    (isCompact ? 4 + 96 + 38 : 4 + 108 + 42) + panelPaddingBottom;
  const ctaEstimate = primaryButtonHeight + buttonGap + primaryButtonMarginBottom;

  const [activeSlide, setActiveSlide] = useState(0);
  const [skipPressed, setSkipPressed] = useState(false);
  const [ctaPressed, setCtaPressed] = useState(false);

  const scrollRef = useRef(null);
  const activeSlideRef = useRef(0);
  const programmaticTargetRef = useRef(null);
  const programmaticTimerRef = useRef(null);
  const continuingRef = useRef(false);
  const mountedRef = useRef(true);
  const prevWidthRef = useRef(width);
  const copyAnim = useRef(new Animated.Value(1)).current;

  const getSlideHeroHeight = (slideIndex) => {
    const footerEstimate =
      slideIndex === SLIDES.length - 1
        ? baseFooterEstimate + ctaEstimate
        : baseFooterEstimate;
    return Math.round(clamp(height - footerEstimate + 14, height * 0.45, height));
  };

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (programmaticTimerRef.current) {
        clearTimeout(programmaticTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (prevWidthRef.current !== width) {
      prevWidthRef.current = width;
      scrollRef.current?.scrollTo({
        x: activeSlideRef.current * width,
        animated: false,
      });
    }
  }, [width]);

  const commitSlide = useCallback(
    (nextIndex) => {
      const clamped = clamp(nextIndex, 0, SLIDES.length - 1);
      if (clamped === activeSlideRef.current) {
        return;
      }
      activeSlideRef.current = clamped;
      setActiveSlide(clamped);
      copyAnim.stopAnimation();
      copyAnim.setValue(0.35);
      Animated.timing(copyAnim, {
        toValue: 1,
        duration: 240,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start();
    },
    [copyAnim],
  );

  const selectSlide = useCallback(
    (index) => {
      const clamped = clamp(index, 0, SLIDES.length - 1);
      programmaticTargetRef.current = clamped;
      if (programmaticTimerRef.current) {
        clearTimeout(programmaticTimerRef.current);
      }
      programmaticTimerRef.current = setTimeout(() => {
        programmaticTargetRef.current = null;
      }, 450);
      commitSlide(clamped);
      scrollRef.current?.scrollTo({ x: clamped * width, animated: true });
    },
    [commitSlide, width],
  );

  const handleScroll = useCallback(
    (event) => {
      if (programmaticTargetRef.current !== null) {
        return;
      }
      const slide = getSlideIndexFromOffset(event.nativeEvent.contentOffset.x, width);
      commitSlide(slide);
    },
    [commitSlide, width],
  );

  const handleScrollEnd = useCallback(
    (event) => {
      if (programmaticTimerRef.current) {
        clearTimeout(programmaticTimerRef.current);
        programmaticTimerRef.current = null;
      }
      const slide = getSlideIndexFromOffset(event.nativeEvent.contentOffset.x, width);
      programmaticTargetRef.current = null;
      commitSlide(slide);
    },
    [commitSlide, width],
  );

  const runAction = useCallback((callback) => {
    if (continuingRef.current || typeof callback !== 'function') {
      return undefined;
    }
    const result = callback();
    if (result && typeof result.then === 'function') {
      continuingRef.current = true;
      return result.finally(() => {
        if (mountedRef.current) {
          continuingRef.current = false;
        }
      });
    }
    return result;
  }, []);

  const currentSlide = SLIDES[activeSlide] || SLIDES[0];
  const lastSlide = activeSlide === SLIDES.length - 1;
  const copyTranslateY = copyAnim.interpolate({
    inputRange: [0.35, 1],
    outputRange: [8, 0],
  });

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />

      <ScrollView
        ref={scrollRef}
        horizontal
        pagingEnabled
        bounces={false}
        overScrollMode="never"
        decelerationRate="fast"
        showsHorizontalScrollIndicator={false}
        scrollEventThrottle={16}
        style={[styles.carousel, { width, height }]}
        contentContainerStyle={[
          styles.carouselContent,
          { width: width * SLIDES.length, height },
        ]}
        onScroll={handleScroll}
        onScrollEndDrag={handleScrollEnd}
        onMomentumScrollEnd={handleScrollEnd}
      >
        {SLIDES.map((slide, index) => {
          const slideHeroHeight = getSlideHeroHeight(index);
          const naturalHeight = width * slide.aspectRatio;
          const shouldAnchorVertically = naturalHeight > slideHeroHeight;
          const topOffset = shouldAnchorVertically
            ? Math.round(
                clamp(
                  slideHeroHeight * 0.48 - naturalHeight * slide.focusY,
                  slideHeroHeight - naturalHeight,
                  0,
                ),
              )
            : 0;

          return (
            <View key={slide.key} style={[styles.heroSlide, { width, height }]}>
              <View style={[styles.heroFrame, { height: slideHeroHeight }]}>
                <Image
                  source={slide.image}
                  resizeMode="cover"
                  style={[
                    styles.heroImage,
                    {
                      width,
                      height: shouldAnchorVertically ? naturalHeight : slideHeroHeight,
                      top: topOffset,
                    },
                  ]}
                  accessible
                  accessibilityLabel={slide.label}
                />
              </View>
            </View>
          );
        })}
      </ScrollView>

      <TopScrim width={width} height={insets.top + 86} />

      <View
        pointerEvents="box-none"
        style={[
          styles.topBar,
          {
            paddingTop: insets.top + (isCompact ? 10 : 14),
            paddingHorizontal: horizontalPadding,
          },
        ]}
      >
        <View
          style={styles.brand}
          accessible
          accessibilityRole="header"
          accessibilityLabel="Welcome to Fashion Hub"
        >
          <BrandCrest />
          <View style={styles.brandTextGroup}>
            <Text style={styles.brandText}>FASHION HUB</Text>
            <Text style={styles.brandCaption}>DRESS STUDIO</Text>
          </View>
        </View>

        {!lastSlide ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Skip welcome slides"
            onPress={() => runAction(onGetStarted)}
            onPressIn={() => setSkipPressed(true)}
            onPressOut={() => setSkipPressed(false)}
            hitSlop={10}
            style={[styles.skipButton, skipPressed && styles.pressed]}
          >
            <Text style={styles.skipText}>Skip</Text>
          </Pressable>
        ) : null}
      </View>

      <View style={styles.footerAnchor} pointerEvents="box-none">
        <VelvetWaveTop width={width} height={waveHeight} />

        <View
          style={[
            styles.bottomPanel,
            {
              paddingHorizontal: horizontalPadding,
              paddingBottom: panelPaddingBottom,
            },
          ]}
        >
          <View style={styles.bottomInner}>
            <Animated.View
              style={[
                styles.copyBlock,
                isCompact && styles.copyBlockCompact,
                {
                  opacity: copyAnim,
                  transform: [{ translateY: copyTranslateY }],
                },
              ]}
            >
              <View style={styles.eyebrowRow}>
                <View style={styles.eyebrowAccent} />
                <Text style={styles.eyebrow}>{currentSlide.label.toUpperCase()}</Text>
              </View>

              <Text
                style={[styles.heroTitle, isCompact && styles.heroTitleCompact]}
                numberOfLines={2}
              >
                {currentSlide.title}
              </Text>

              <Text
                style={[styles.heroSubtitle, isCompact && styles.heroSubtitleCompact]}
                numberOfLines={2}
              >
                {currentSlide.subtitle}
              </Text>
            </Animated.View>

            <View
              style={[
                styles.paginationRow,
                isCompact && styles.paginationRowCompact,
              ]}
            >
              <View style={styles.pagination} accessibilityRole="tablist">
                {SLIDES.map((slide, index) => {
                  const isActive = activeSlide === index;
                  return (
                    <Pressable
                      key={slide.key}
                      accessibilityRole="tab"
                      accessibilityLabel={`Welcome slide ${index + 1} of ${SLIDES.length}`}
                      accessibilityState={{ selected: isActive }}
                      onPress={() => selectSlide(index)}
                      hitSlop={8}
                      style={styles.paginationTarget}
                    >
                      <View
                        style={[
                          styles.paginationDot,
                          isActive && styles.paginationDotActive,
                        ]}
                      />
                    </Pressable>
                  );
                })}
              </View>

              <View style={styles.counterGroup}>
                {!lastSlide ? <Text style={styles.swipeHint}>Swipe</Text> : null}
                <Text style={styles.stepCounter}>
                  {`0${activeSlide + 1} / 0${SLIDES.length}`}
                </Text>
              </View>
            </View>

            {lastSlide ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Get started"
                onPress={() => runAction(onGetStarted)}
                onPressIn={() => setCtaPressed(true)}
                onPressOut={() => setCtaPressed(false)}
                style={[
                  styles.primaryButton,
                  isCompact
                    ? styles.primaryButtonCompactMargin
                    : styles.primaryButtonRegularMargin,
                  {
                    height: primaryButtonHeight,
                    borderRadius: primaryButtonHeight / 2,
                    marginTop: buttonGap,
                  },
                  ctaPressed && styles.pressed,
                ]}
              >
                <View
                  pointerEvents="none"
                  style={[
                    styles.primaryButtonSheenLine,
                    { left: primaryButtonHeight / 2, right: primaryButtonHeight / 2 },
                  ]}
                />
                <Text style={styles.primaryButtonText}>Get Started</Text>
                <View pointerEvents="none" style={styles.primaryButtonArrow}>
                  <ArrowRightIcon size={18} color="#FFF4CC" strokeWidth={2.2} />
                </View>
              </Pressable>
            ) : null}
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1F001C',
  },
  carousel: {
    ...StyleSheet.absoluteFill,
  },
  carouselContent: {
    alignItems: 'flex-start',
  },
  heroSlide: {
    backgroundColor: '#1F001C',
  },
  heroFrame: {
    width: '100%',
    overflow: 'hidden',
    backgroundColor: '#2E0329',
  },
  heroImage: {
    position: 'absolute',
    left: 0,
  },
  topScrim: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
  topBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  brand: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 6,
    paddingRight: 14,
    paddingVertical: 6,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(244, 221, 167, 0.56)',
    backgroundColor: 'rgba(42, 0, 36, 0.66)',
  },
  crestFrame: {
    width: 34,
    height: 34,
    marginRight: 9,
  },
  brandTextGroup: {
    justifyContent: 'center',
  },
  brandText: {
    fontFamily: SERIF_FONT,
    color: '#FFF6DE',
    fontSize: 13.5,
    fontWeight: '700',
    letterSpacing: 1.5,
    includeFontPadding: false,
  },
  brandCaption: {
    marginTop: 2,
    color: '#F2CE74',
    fontSize: 8,
    fontWeight: '700',
    letterSpacing: 2.3,
    includeFontPadding: false,
  },
  skipButton: {
    minWidth: 72,
    minHeight: 38,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 19,
    borderWidth: 2,
    borderColor: '#690858',
    backgroundColor: '#FFFFFF',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.18,
    shadowRadius: 4,
    elevation: 4,
  },
  skipText: {
    color: '#4E0644',
    fontSize: 13.5,
    fontWeight: '700',
    letterSpacing: 0.3,
    includeFontPadding: false,
  },
  footerAnchor: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
  },
  waveWrap: {
    marginBottom: -1,
  },
  bottomPanel: {
    width: '100%',
    paddingTop: 4,
    backgroundColor: '#240021',
  },
  bottomInner: {
    width: '100%',
    maxWidth: 460,
    alignSelf: 'center',
  },
  copyBlock: {
    width: '100%',
    minHeight: 108,
    justifyContent: 'flex-start',
  },
  copyBlockCompact: {
    minHeight: 96,
  },
  eyebrowRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  eyebrowAccent: {
    width: 18,
    height: 1.5,
    borderRadius: 1,
    backgroundColor: '#F2CE74',
    marginRight: 8,
  },
  eyebrow: {
    color: '#F2CE74',
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 1.8,
  },
  heroTitle: {
    maxWidth: 360,
    marginTop: 7,
    fontFamily: SERIF_FONT,
    color: '#FFFBF2',
    fontSize: 26,
    fontWeight: '700',
    lineHeight: 32,
    letterSpacing: -0.2,
  },
  heroTitleCompact: {
    fontSize: 23,
    lineHeight: 28,
    marginTop: 6,
  },
  heroSubtitle: {
    maxWidth: 360,
    marginTop: 6,
    color: 'rgba(255, 244, 224, 0.78)',
    fontSize: 13.5,
    fontWeight: '400',
    lineHeight: 19,
  },
  heroSubtitleCompact: {
    marginTop: 4,
    fontSize: 12.5,
    lineHeight: 17.5,
  },
  paginationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 34,
    marginTop: 8,
  },
  paginationRowCompact: {
    marginTop: 4,
  },
  pagination: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  paginationTarget: {
    minWidth: 28,
    minHeight: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  paginationDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: 'rgba(255, 244, 220, 0.34)',
  },
  paginationDotActive: {
    width: 26,
    backgroundColor: '#F2CE74',
  },
  counterGroup: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  swipeHint: {
    color: 'rgba(255, 244, 224, 0.56)',
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.8,
    marginRight: 10,
  },
  stepCounter: {
    color: 'rgba(244, 221, 167, 0.74)',
    fontSize: 11.5,
    fontWeight: '700',
    letterSpacing: 1.2,
  },
  primaryButton: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 48,
    borderWidth: 1.5,
    borderColor: '#E5BD67',
    backgroundColor: '#690858',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.34,
    shadowRadius: 10,
    elevation: 6,
  },
  primaryButtonRegularMargin: {
    marginBottom: 18,
  },
  primaryButtonCompactMargin: {
    marginBottom: 12,
  },
  primaryButtonSheenLine: {
    position: 'absolute',
    top: 1,
    height: 1,
    borderRadius: 1,
    backgroundColor: 'rgba(255, 245, 210, 0.42)',
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
    lineHeight: 20,
    letterSpacing: 0.4,
    textAlign: 'center',
    textAlignVertical: 'center',
    includeFontPadding: false,
  },
  primaryButtonArrow: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    right: 20,
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.84,
    transform: [{ scale: 0.985 }],
  },
});
