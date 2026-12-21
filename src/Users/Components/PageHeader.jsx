import React, { useId, useState } from 'react';
import {
  Image,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import PageContainer from './PageContainer';

const PAGE_HEADER_IMAGE = require('../../Images/pageheadermobile.png');
// Exact natural dimensions of src/Images/pageheadermobile.png (2048 x 768 => 8:3)
const IMAGE_ASPECT_RATIO = 2048 / 768;
const BORDER_HEIGHT = 3;

export default function PageHeader({
  title,
  subtitle,
  eyebrow,
  className = '',
}) {
  const { width: screenWidth } = useWindowDimensions();
  const [containerWidth, setContainerWidth] = useState(0);
  const rawId = useId();
  const gradientId = `pageHdrScrim_${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const headerWidth = Math.round(
    containerWidth > 0 ? containerWidth : Math.max(screenWidth, 300),
  );
  // Exact 2048x768 aspect ratio so the entire image shows with zero cropping
  // and stays shorter than the Home hero banner (0.58 aspect ratio).
  const imageHeight = Math.round(headerWidth / IMAGE_ASPECT_RATIO);
  const totalHeight = imageHeight + BORDER_HEIGHT;

  const handleLayout = event => {
    const nextWidth = Math.round(event.nativeEvent.layout.width);
    if (nextWidth > 0 && Math.abs(nextWidth - containerWidth) > 1) {
      setContainerWidth(nextWidth);
    }
  };

  return (
    <View
      onLayout={handleLayout}
      accessibilityRole="header"
      className={`w-full ${className}`}
    >
      <View
        style={[
          styles.card,
          { width: headerWidth, height: totalHeight },
        ]}
      >
        <Image
          source={PAGE_HEADER_IMAGE}
          resizeMode="cover"
          accessible={false}
          style={[
            styles.bgImage,
            { width: headerWidth, height: imageHeight },
          ]}
        />

        <View
          pointerEvents="none"
          style={[
            styles.scrimWrap,
            { width: headerWidth, height: imageHeight },
          ]}
        >
          <Svg
            width={headerWidth}
            height={imageHeight}
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
          >
            <Defs>
              <LinearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="0%">
                <Stop offset="0%" stopColor="#3B0029" stopOpacity="0.62" />
                <Stop offset="34%" stopColor="#3B0029" stopOpacity="0.34" />
                <Stop offset="52%" stopColor="#3B0029" stopOpacity="0.06" />
                <Stop offset="66%" stopColor="#3B0029" stopOpacity="0" />
                <Stop offset="100%" stopColor="#3B0029" stopOpacity="0" />
              </LinearGradient>
            </Defs>
            <Rect
              x="0"
              y="0"
              width="100"
              height="100"
              fill={`url(#${gradientId})`}
            />
          </Svg>
        </View>

        <View style={{ width: headerWidth, height: imageHeight }}>
          <PageContainer className="flex-1 justify-center py-2">
            <View className="w-[50%] max-w-[360px]">
              {eyebrow ? (
                <Text
                  numberOfLines={1}
                  className="text-[9px] font-bold uppercase tracking-[1.4px] text-[#FFE05C]"
                >
                  {eyebrow}
                </Text>
              ) : null}
              <Text
                numberOfLines={2}
                adjustsFontSizeToFit
                minimumFontScale={0.8}
                className="mt-0.5 font-serif text-[21px] font-extrabold leading-[25px] text-[#FFF7E5] sm:text-[26px] sm:leading-[30px]"
              >
                {title}
              </Text>
              <View className="my-1.5 flex-row items-center">
                <View className="h-[1.5px] w-10 rounded-full bg-[#F6C744]" />
                <View className="mx-1 h-1.5 w-1.5 rotate-45 bg-[#FFE05C]" />
                <View className="h-[1.5px] w-6 rounded-full bg-[#D8A940]/80" />
              </View>
              {subtitle ? (
                <Text
                  numberOfLines={2}
                  className="text-[11px] font-medium leading-[15px] text-[#FFF7E5]/90"
                >
                  {subtitle}
                </Text>
              ) : null}
            </View>
          </PageContainer>
        </View>

        <View pointerEvents="none" style={styles.bottomBorder} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    position: 'relative',
    overflow: 'hidden',
    backgroundColor: '#4A0034',
  },
  bgImage: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
  scrimWrap: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
  bottomBorder: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: BORDER_HEIGHT,
    backgroundColor: '#D8A940',
  },
});
