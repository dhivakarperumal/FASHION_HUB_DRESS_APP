import React from 'react';
import { Image, Platform, StyleSheet, Text, View } from 'react-native';
import Svg, {
  Defs,
  LinearGradient,
  Rect,
  Stop,
} from 'react-native-svg';

const SERIF_FONT = Platform.select({ ios: 'Georgia', android: 'serif' });

export default function AuthBrandHeader() {
  return (
    <View style={styles.header}>
      <Image
        source={require('../Images/mobilelogoapp.png')}
        style={styles.logoImage}
        resizeMode="contain"
        accessibilityRole="image"
        accessibilityLabel="Fashion Hub logo"
      />

      <Text style={styles.brandTitle}>Fashion Hub</Text>

      <View style={styles.subtitleRow}>
        <Svg width={68} height={2} viewBox="0 0 68 2" pointerEvents="none">
          <Defs>
            <LinearGradient id="fhRuleLeft" x1="0%" y1="0%" x2="100%" y2="0%">
              <Stop offset="0%" stopColor="#E4C179" stopOpacity="0.25" />
              <Stop offset="100%" stopColor="#CE9843" stopOpacity="0.95" />
            </LinearGradient>
          </Defs>
          <Rect x="0" y="0.4" width="68" height="1.2" rx="0.6" fill="url(#fhRuleLeft)" />
        </Svg>
        <Text style={styles.brandSubtitle}>&amp; Dress Studio</Text>
        <Svg width={68} height={2} viewBox="0 0 68 2" pointerEvents="none">
          <Defs>
            <LinearGradient id="fhRuleRight" x1="0%" y1="0%" x2="100%" y2="0%">
              <Stop offset="0%" stopColor="#CE9843" stopOpacity="0.95" />
              <Stop offset="100%" stopColor="#E4C179" stopOpacity="0.25" />
            </LinearGradient>
          </Defs>
          <Rect x="0" y="0.4" width="68" height="1.2" rx="0.6" fill="url(#fhRuleRight)" />
        </Svg>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexShrink: 0,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 8,
    paddingBottom: 6,
    marginBottom: 14,
  },
  logoImage: {
    width: 118,
    height: 116,
  },
  brandTitle: {
    marginTop: 12,
    fontFamily: SERIF_FONT,
    fontSize: 25,
    fontWeight: '700',
    lineHeight: 31,
    color: '#3A023D',
    letterSpacing: -0.2,
    textAlign: 'center',
  },
  subtitleRow: {
    marginTop: 4,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandSubtitle: {
    marginHorizontal: 10,
    fontSize: 14.5,
    fontWeight: '500',
    color: '#5B5360',
    letterSpacing: 0.2,
  },
});
