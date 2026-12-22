import React from 'react';
import { Image, Platform, StyleSheet, Text, View } from 'react-native';
import Svg, {
  Defs,
  LinearGradient,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';

const SERIF_FONT = Platform.select({ ios: 'Georgia', android: 'serif' });

export default function AuthBrandHeader() {
  return (
    <View style={styles.header}>
      <View style={styles.logoOuter}>
        <Svg
          width={126}
          height={126}
          viewBox="0 0 126 126"
          style={styles.logoGlowSvg}
          pointerEvents="none"
        >
          <Defs>
            <RadialGradient id="fhLogoAura" cx="50%" cy="50%" r="50%">
              <Stop offset="0%" stopColor="#D694D8" stopOpacity="0.48" />
              <Stop offset="65%" stopColor="#E6B3D9" stopOpacity="0.22" />
              <Stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
            </RadialGradient>
            <LinearGradient id="fhLogoGoldRim" x1="0%" y1="0%" x2="100%" y2="100%">
              <Stop offset="0%" stopColor="#FFF7D1" />
              <Stop offset="22%" stopColor="#D49A3E" />
              <Stop offset="48%" stopColor="#FFF1B8" />
              <Stop offset="76%" stopColor="#B87A24" />
              <Stop offset="100%" stopColor="#F8D882" />
            </LinearGradient>
            <LinearGradient id="fhLogoSheen" x1="0%" y1="0%" x2="100%" y2="100%">
              <Stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.42" />
              <Stop offset="40%" stopColor="#FFFFFF" stopOpacity="0.06" />
              <Stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
            </LinearGradient>
          </Defs>
          <Rect x="0" y="0" width="126" height="126" rx="34" fill="url(#fhLogoAura)" />
          <Rect
            x="4"
            y="4"
            width="118"
            height="118"
            rx="30"
            fill="#4B0047"
            stroke="url(#fhLogoGoldRim)"
            strokeWidth="3.2"
          />
          <Rect
            x="6"
            y="6"
            width="114"
            height="56"
            rx="28"
            fill="url(#fhLogoSheen)"
          />
        </Svg>
        <View style={styles.logoFrame}>
          <Image
            source={require('../Images/logo.jpeg')}
            style={styles.logoImage}
            resizeMode="cover"
            accessible={false}
          />
          <Svg
            width={108}
            height={108}
            viewBox="0 0 108 108"
            style={StyleSheet.absoluteFill}
            pointerEvents="none"
          >
            <Defs>
              <LinearGradient id="fhLogoGlass" x1="0%" y1="0%" x2="70%" y2="80%">
                <Stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.22" />
                <Stop offset="38%" stopColor="#FFFFFF" stopOpacity="0.04" />
                <Stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
              </LinearGradient>
            </Defs>
            <Rect
              x="0"
              y="0"
              width="108"
              height="108"
              rx="25"
              fill="url(#fhLogoGlass)"
            />
          </Svg>
        </View>
      </View>

      <Text style={styles.brandTitle}>Fashion Hub</Text>

      <View style={styles.subtitleRow}>
        <Svg width={68} height={2} viewBox="0 0 68 2" pointerEvents="none">
          <Defs>
            <LinearGradient id="fhRuleLeft" x1="0%" y1="0%" x2="100%" y2="0%">
              <Stop offset="0%" stopColor="#D6A85A" stopOpacity="0.25" />
              <Stop offset="100%" stopColor="#C9923F" stopOpacity="0.95" />
            </LinearGradient>
          </Defs>
          <Rect x="0" y="0.4" width="68" height="1.2" rx="0.6" fill="url(#fhRuleLeft)" />
        </Svg>
        <Text style={styles.brandSubtitle}>&amp; Dress Studio</Text>
        <Svg width={68} height={2} viewBox="0 0 68 2" pointerEvents="none">
          <Defs>
            <LinearGradient id="fhRuleRight" x1="0%" y1="0%" x2="100%" y2="0%">
              <Stop offset="0%" stopColor="#C9923F" stopOpacity="0.95" />
              <Stop offset="100%" stopColor="#D6A85A" stopOpacity="0.25" />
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
    height: 212,
    flexShrink: 0,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  logoOuter: {
    width: 126,
    height: 126,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoGlowSvg: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
  logoFrame: {
    width: 108,
    height: 108,
    borderRadius: 25,
    overflow: 'hidden',
    backgroundColor: '#4A0045',
    shadowColor: '#5B0A56',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.28,
    shadowRadius: 16,
    elevation: 9,
  },
  logoImage: {
    width: 108,
    height: 108,
    borderRadius: 25,
  },
  brandTitle: {
    marginTop: 10,
    fontFamily: SERIF_FONT,
    fontSize: 40,
    fontWeight: '700',
    lineHeight: 46,
    color: '#3A023D',
    letterSpacing: -0.4,
    textAlign: 'center',
  },
  subtitleRow: {
    marginTop: 4,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandSubtitle: {
    marginHorizontal: 12,
    fontSize: 17,
    fontWeight: '500',
    color: '#5B5360',
    letterSpacing: 0.2,
  },
});
