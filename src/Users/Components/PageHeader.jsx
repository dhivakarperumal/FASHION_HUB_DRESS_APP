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
const BORDER_HEIGHT = 3;

export default function PageHeader({ title, className = '' }) {
  const { width: screenWidth } = useWindowDimensions();
  const [containerWidth, setContainerWidth] = useState(0);
  const headerWidth = Math.round(
    containerWidth > 0 ? containerWidth : Math.max(screenWidth, 300),
  );
  // Compact full-width banner height (significantly shorter than the 0.58 hero banner)
  const imageHeight = Math.min(170, Math.max(116, Math.round(headerWidth * 0.335)));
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
          <PageContainer className="flex-1 justify-center py-1">
            <View style={styles.copyBox}>
              <Text
                numberOfLines={2}
                adjustsFontSizeToFit
                minimumFontScale={0.8}
                style={styles.titleText}
                className="font-serif text-[21px] font-extrabold leading-[25px] sm:text-[26px] sm:leading-[30px]"
              >
                {title}
              </Text>
              <View className="mt-1.5 flex-row items-center">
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
  copyBox: {
    marginLeft: '9%',
    width: '39%',
    maxWidth: 320,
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
