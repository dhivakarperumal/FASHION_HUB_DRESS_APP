import React, { useState } from 'react';
import {
  Image,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import PageContainer from './PageContainer';

const PAGE_HEADER_IMAGE = require('../../Images/pageheadermobile.png');
// Exact natural dimensions of src/Images/pageheadermobile.png (2048 x 768 => 8:3)
const IMAGE_ASPECT_RATIO = 2048 / 768;
const BORDER_HEIGHT = 3;

export default function PageHeader({ title, className = '' }) {
  const { width: screenWidth } = useWindowDimensions();
  const [containerWidth, setContainerWidth] = useState(0);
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
        style={[styles.card, { width: headerWidth, height: totalHeight }]}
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

        <View style={{ width: headerWidth, height: imageHeight }}>
          <PageContainer className="flex-1 justify-center py-2">
            <View className="ml-8 w-[46%] max-w-[340px]">
              <Text
                numberOfLines={2}
                adjustsFontSizeToFit
                minimumFontScale={0.8}
                style={styles.titleText}
                className="font-serif text-[23px] font-extrabold leading-[28px] sm:text-[28px] sm:leading-[33px]"
              >
                {title}
              </Text>
              <View className="mt-2 flex-row items-center">
                <View style={styles.linePrimary} />
                <View style={styles.lineDiamond} />
                <View style={styles.lineAccent} />
              </View>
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
    backgroundColor: '#F6E6F9',
  },
  bgImage: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
  titleText: {
    color: '#4A0034',
  },
  linePrimary: {
    width: 48,
    height: 2.5,
    borderRadius: 999,
    backgroundColor: '#7A0E5C',
  },
  lineDiamond: {
    width: 7,
    height: 7,
    marginHorizontal: 6,
    backgroundColor: '#C9921E',
    transform: [{ rotate: '45deg' }],
  },
  lineAccent: {
    width: 22,
    height: 2,
    borderRadius: 999,
    backgroundColor: '#C9921E',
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
