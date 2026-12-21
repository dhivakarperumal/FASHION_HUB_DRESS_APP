import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
  type PropsWithChildren,
  type LayoutChangeEvent,
} from 'react';
import {
  Animated,
  Easing,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

type SkeletonCardVariant = 'product' | 'list' | 'compact' | 'adminProduct';
type SkeletonLayout = 'list' | 'grid';

type SkeletonSurfaceProps = {
  className?: string;
  image?: boolean;
  style?: StyleProp<ViewStyle>;
};

type SkeletonCardProps = {
  className?: string;
  layout?: SkeletonLayout;
  variant?: SkeletonCardVariant;
};

type SkeletonListProps = {
  className?: string;
  count?: number;
  layout?: SkeletonLayout;
  variant?: SkeletonCardVariant;
};

const SkeletonAnimationContext = createContext<Animated.Value | null>(null);

function useShimmerProgress() {
  const sharedProgress = useContext(SkeletonAnimationContext);
  const localProgress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (sharedProgress) return undefined;

    const animation = Animated.loop(
      Animated.timing(localProgress, {
        toValue: 1,
        duration: 1250,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    );
    animation.start();
    return () => animation.stop();
  }, [localProgress, sharedProgress]);

  return sharedProgress || localProgress;
}

export function SkeletonProvider({ children }: PropsWithChildren) {
  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const animation = Animated.loop(
      Animated.timing(progress, {
        toValue: 1,
        duration: 1250,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    );
    animation.start();
    return () => animation.stop();
  }, [progress]);

  return (
    <SkeletonAnimationContext.Provider value={progress}>
      {children}
    </SkeletonAnimationContext.Provider>
  );
}

function SkeletonSurface({
  className = '',
  image = false,
  style,
}: SkeletonSurfaceProps) {
  const progress = useShimmerProgress();
  const gradientId = useId().replace(/:/g, '');
  const [width, setWidth] = useState(0);
  const onLayout = useCallback((event: LayoutChangeEvent) => {
    setWidth(event.nativeEvent.layout.width);
  }, []);
  const shimmerWidth = width * 0.42;
  const translateX = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [-shimmerWidth, width],
  });
  const baseClassName = image
    ? 'overflow-hidden rounded-xl bg-[#EADFE1]'
    : 'overflow-hidden rounded-md bg-[#EADFE1]';

  return (
    <View
      accessible={false}
      onLayout={onLayout}
      style={style}
      className={`${baseClassName} ${className}`}
    >
      {width > 0 ? (
        <Animated.View
          pointerEvents="none"
          style={{
            position: 'absolute',
            top: 0,
            bottom: 0,
            width: shimmerWidth,
            transform: [{ translateX }],
          }}
        >
          <Svg width="100%" height="100%">
            <Defs>
              <LinearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="0%">
                <Stop offset="0%" stopColor="#FFFFFF" stopOpacity="0" />
                <Stop offset="50%" stopColor="#FFFFFF" stopOpacity="0.72" />
                <Stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
              </LinearGradient>
            </Defs>
            <Rect width="100%" height="100%" fill={`url(#${gradientId})`} />
          </Svg>
        </Animated.View>
      ) : null}
    </View>
  );
}

export function SkeletonText({
  className = '',
  style,
}: { className?: string; style?: StyleProp<ViewStyle> }) {
  return <SkeletonSurface className={className} style={style} />;
}

export function SkeletonImage({
  className = '',
  style,
}: { className?: string; style?: StyleProp<ViewStyle> }) {
  return <SkeletonSurface image className={className} style={style} />;
}

export function SkeletonBlock({
  className = '',
  style,
}: { className?: string; style?: StyleProp<ViewStyle> }) {
  return <SkeletonText className={className} style={style} />;
}

export function SkeletonCard({
  className = '',
  layout = 'list',
  variant = 'list',
}: SkeletonCardProps) {
  if (variant === 'product') {
    return (
      <View className={`w-[48%] rounded-2xl border border-border bg-surface p-2 ${className}`}>
        <SkeletonImage className="aspect-[3/4] rounded-xl" />
        <SkeletonText className="mt-3 h-3 w-3/4" />
        <SkeletonText className="mt-2 h-3 w-1/2" />
        <SkeletonText className="mt-3 h-4 w-1/3" />
      </View>
    );
  }

  if (variant === 'adminProduct') {
    return layout === 'grid' ? (
      <View className={`w-[48%] overflow-hidden rounded-2xl border border-border bg-surface ${className}`}>
        <SkeletonImage className="h-40 w-full rounded-none" />
        <View className="p-3">
          <SkeletonText className="h-3 w-1/3" />
          <SkeletonText className="mt-2 h-4 w-3/4" />
          <SkeletonText className="mt-2 h-3 w-1/2" />
          <View className="mt-3 flex-row justify-between">
            <SkeletonText className="h-4 w-1/3" />
            <SkeletonText className="h-5 w-16 rounded-lg" />
          </View>
        </View>
        <View className="flex-row border-t border-border px-2 py-2">
          {[0, 1, 2, 3].map((index) => (
            <SkeletonText key={index} className="mx-1 h-9 flex-1 rounded-lg" />
          ))}
        </View>
      </View>
    ) : (
      <View className={`w-full overflow-hidden rounded-2xl border border-border bg-surface ${className}`}>
        <View className="flex-row items-center gap-3 p-3">
          <SkeletonImage className="h-[68px] w-[68px] rounded-xl" />
          <View className="flex-1">
            <SkeletonText className="h-3 w-1/3" />
            <SkeletonText className="mt-2 h-4 w-3/4" />
            <SkeletonText className="mt-2 h-3 w-1/2" />
            <View className="mt-2 flex-row justify-between">
              <SkeletonText className="h-4 w-1/3" />
              <SkeletonText className="h-5 w-16 rounded-lg" />
            </View>
          </View>
        </View>
        <View className="flex-row border-t border-border px-2 py-2">
          {[0, 1, 2, 3].map((index) => (
            <SkeletonText key={index} className="mx-1 h-9 flex-1 rounded-lg" />
          ))}
        </View>
      </View>
    );
  }

  if (variant === 'compact') {
    return layout === 'grid' ? (
      <View className={`w-[48%] rounded-2xl border border-border bg-surface p-3 ${className}`}>
        <SkeletonImage className="h-14 w-14 rounded-xl" />
        <SkeletonText className="mt-3 h-3 w-3/4" />
        <SkeletonText className="mt-2 h-3 w-1/2" />
      </View>
    ) : (
      <View className={`min-h-[68px] w-full flex-row items-center rounded-2xl border border-border bg-surface p-3 ${className}`}>
        <SkeletonImage className="h-10 w-10 rounded-xl" />
        <View className="ml-3 flex-1">
          <SkeletonText className="h-3 w-2/3" />
          <SkeletonText className="mt-2 h-3 w-1/2" />
        </View>
        <SkeletonText className="ml-3 h-8 w-8 rounded-full" />
      </View>
    );
  }

  return (
    <View className={`w-full flex-row items-center rounded-2xl border border-border bg-surface p-3 ${className}`}>
      <SkeletonImage className="h-24 w-20 rounded-xl" />
      <View className="ml-3 flex-1">
        <SkeletonText className="h-3 w-3/4" />
        <SkeletonText className="mt-2 h-3 w-1/2" />
        <SkeletonText className="mt-3 h-4 w-1/3" />
        <SkeletonText className="mt-3 h-7 w-24 rounded-full" />
      </View>
    </View>
  );
}

export function SkeletonList({
  className = '',
  count = 5,
  layout = 'list',
  variant = 'list',
}: SkeletonListProps) {
  const isGrid = variant === 'product' || layout === 'grid';

  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel="Loading content"
      className={`${isGrid ? 'flex-row flex-wrap justify-between gap-y-3' : 'gap-3'} ${className}`}
    >
      {Array.from({ length: count }, (_, index) => (
        <SkeletonCard
          key={`skeleton-card-${index}`}
          variant={variant}
          layout={layout}
        />
      ))}
    </View>
  );
}

export function ProductGridSkeleton({ count = 4, className = '' }: { count?: number; className?: string }) {
  return <SkeletonList variant="product" count={count} className={className} />;
}

export function ItemListSkeleton({ count = 4, className = '' }: { count?: number; className?: string }) {
  return <SkeletonList variant="list" count={count} className={className} />;
}
