import React from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import Svg, {
  Defs,
  LinearGradient,
  Path,
  Polygon,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';

const SERIF_FONT = Platform.select({ ios: 'Georgia', android: 'serif' });

export default function AuthBrandHeader() {
  return (
    <View style={styles.header}>
      <View style={styles.logoOuter} accessibilityRole="image" accessibilityLabel="Fashion Hub logo">
        <View style={styles.logoAuraWrap} pointerEvents="none">
          <Svg width={138} height={138} viewBox="0 0 138 138">
            <Defs>
              <RadialGradient id="fhLogoAura" cx="50%" cy="50%" r="50%">
                <Stop offset="0%" stopColor="#D67BD0" stopOpacity="0.46" />
                <Stop offset="60%" stopColor="#E6A9D4" stopOpacity="0.22" />
                <Stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
              </RadialGradient>
            </Defs>
            <Rect x="0" y="0" width="138" height="138" rx="38" fill="url(#fhLogoAura)" />
          </Svg>
        </View>

        <View style={styles.logoFrame}>
          <View style={StyleSheet.absoluteFill} pointerEvents="none">
            <Svg width={108} height={108} viewBox="0 0 108 108">
              <Defs>
                <LinearGradient id="fhLogoSatinBase" x1="12%" y1="0%" x2="88%" y2="100%">
                  <Stop offset="0%" stopColor="#921978" />
                  <Stop offset="34%" stopColor="#650656" />
                  <Stop offset="68%" stopColor="#420042" />
                  <Stop offset="100%" stopColor="#28002A" />
                </LinearGradient>
                <RadialGradient id="fhLogoSilkGlow" cx="30%" cy="22%" r="62%">
                  <Stop offset="0%" stopColor="#DA4DB8" stopOpacity="0.58" />
                  <Stop offset="48%" stopColor="#8E1478" stopOpacity="0.22" />
                  <Stop offset="100%" stopColor="#320032" stopOpacity="0" />
                </RadialGradient>
                <RadialGradient id="fhLogoRightGlow" cx="84%" cy="56%" r="52%">
                  <Stop offset="0%" stopColor="#B82C9A" stopOpacity="0.34" />
                  <Stop offset="100%" stopColor="#320032" stopOpacity="0" />
                </RadialGradient>
                <LinearGradient id="fhLogoFold" x1="0%" y1="0%" x2="100%" y2="100%">
                  <Stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.22" />
                  <Stop offset="55%" stopColor="#FFFFFF" stopOpacity="0.04" />
                  <Stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
                </LinearGradient>
                <LinearGradient id="fhLogoTopGloss" x1="0%" y1="0%" x2="0%" y2="100%">
                  <Stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.26" />
                  <Stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
                </LinearGradient>
                <LinearGradient id="fhLogoGoldRim" x1="0%" y1="0%" x2="100%" y2="100%">
                  <Stop offset="0%" stopColor="#FFF7D0" />
                  <Stop offset="20%" stopColor="#D49A3E" />
                  <Stop offset="48%" stopColor="#FFF1B6" />
                  <Stop offset="76%" stopColor="#B5751F" />
                  <Stop offset="100%" stopColor="#F6D57C" />
                </LinearGradient>
                <LinearGradient id="fhEmblemGold" x1="0%" y1="0%" x2="100%" y2="100%">
                  <Stop offset="0%" stopColor="#FFF4C2" />
                  <Stop offset="48%" stopColor="#F2CE74" />
                  <Stop offset="100%" stopColor="#D59A3D" />
                </LinearGradient>
                <LinearGradient id="fhHangerGold" x1="0%" y1="0%" x2="0%" y2="100%">
                  <Stop offset="0%" stopColor="#FFF5C8" />
                  <Stop offset="55%" stopColor="#F2CC70" />
                  <Stop offset="100%" stopColor="#CA9034" />
                </LinearGradient>
              </Defs>

              {/* Rounded purple satin body */}
              <Rect x="2" y="2" width="104" height="104" rx="25" fill="url(#fhLogoSatinBase)" />
              <Rect x="2" y="2" width="104" height="104" rx="25" fill="url(#fhLogoSilkGlow)" />
              <Rect x="2" y="2" width="104" height="104" rx="25" fill="url(#fhLogoRightGlow)" />

              {/* Subtle satin light fold */}
              <Polygon points="2,2 48,2 106,62 106,106 70,106 2,40" fill="url(#fhLogoFold)" opacity="0.45" />
              <Rect x="5" y="4" width="98" height="36" rx="18" fill="url(#fhLogoTopGloss)" opacity="0.65" />

              {/* Soft inner highlight ring */}
              <Rect
                x="5"
                y="5"
                width="98"
                height="98"
                rx="22"
                fill="none"
                stroke="#FFF0C4"
                strokeOpacity="0.22"
                strokeWidth="0.9"
              />

              {/* Crisp metallic gold outer border */}
              <Rect
                x="1.6"
                y="1.6"
                width="104.8"
                height="104.8"
                rx="25.5"
                fill="none"
                stroke="url(#fhLogoGoldRim)"
                strokeWidth="2.8"
              />

              {/* Gold coat hanger */}
              <Path
                d="M50.3 18.6 C50.3 15.2 53.2 13.4 55.6 14.3 C57.8 15.2 58.2 18.1 56.2 20.1 L54 22.1 L54 24.4"
                fill="none"
                stroke="url(#fhHangerGold)"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <Path
                d="M54 24.2 C48.5 27.2 35.2 33.8 26.8 39.2 C25.2 40.2 26.2 42.3 28.0 41.3 C36.2 36.8 46.8 30.8 54 27.6 C61.2 30.8 71.8 36.8 80.0 41.3 C81.8 42.3 82.8 40.2 81.2 39.2 C72.8 33.8 59.5 27.2 54 24.2 Z"
                fill="url(#fhHangerGold)"
              />

              {/* Delicate bottom gold flourish */}
              <Path
                d="M54 88.2 C52.4 85.4 50.8 84.8 49.4 85.6 C51.1 86.7 52.3 87.9 54 90.2 C55.7 87.9 56.9 86.7 58.6 85.6 C57.2 84.8 55.6 85.4 54 88.2 Z"
                fill="url(#fhEmblemGold)"
              />
              <Path
                d="M54 90.2 C50.8 88.8 47.4 88.9 44.8 90.7 C47.7 91.6 51.0 91.4 54 90.2 Z"
                fill="url(#fhEmblemGold)"
              />
              <Path
                d="M54 90.2 C57.2 88.8 60.6 88.9 63.2 90.7 C60.3 91.6 57.0 91.4 54 90.2 Z"
                fill="url(#fhEmblemGold)"
              />
              <Path
                d="M52.8 90.9 C49.8 92.2 46.9 94.0 45.2 96.4 C48.4 95.3 51.4 93.4 52.8 90.9 Z"
                fill="url(#fhEmblemGold)"
                opacity="0.92"
              />
              <Path
                d="M55.2 90.9 C58.2 92.2 61.1 94.0 62.8 96.4 C59.6 95.3 56.6 93.4 55.2 90.9 Z"
                fill="url(#fhEmblemGold)"
                opacity="0.92"
              />
              <Path
                d="M44.2 88.5 C40.5 87.4 36.2 87.3 32.8 87.9 C36.2 88.9 40.3 89.2 44.2 88.5 Z"
                fill="url(#fhEmblemGold)"
                opacity="0.88"
              />
              <Path
                d="M63.8 88.5 C67.5 87.4 71.8 87.3 75.2 87.9 C71.8 88.9 67.7 89.2 63.8 88.5 Z"
                fill="url(#fhEmblemGold)"
                opacity="0.88"
              />
              <Path
                d="M52.6 85.4 C52.9 84.1 53.4 83.2 54 82.4 C54.6 83.2 55.1 84.1 55.4 85.4 Z"
                fill="url(#fhEmblemGold)"
              />
            </Svg>
          </View>

          <View style={styles.logoTextWrap} pointerEvents="none">
            <Text style={styles.logoWordTop}>FASHION</Text>
            <Text style={styles.logoWordBottom}>HUB</Text>
          </View>
        </View>
      </View>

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
  logoOuter: {
    width: 118,
    height: 116,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoAuraWrap: {
    position: 'absolute',
    width: 138,
    height: 138,
    top: -11,
    left: -10,
  },
  logoFrame: {
    width: 108,
    height: 108,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#4A0045',
    shadowColor: '#6D0D68',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 9,
  },
  logoTextWrap: {
    marginTop: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoWordTop: {
    fontFamily: SERIF_FONT,
    fontSize: 16.5,
    fontWeight: '700',
    lineHeight: 19,
    color: '#FCE19B',
    letterSpacing: 0.5,
    textShadowColor: 'rgba(28, 0, 28, 0.72)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
    includeFontPadding: false,
  },
  logoWordBottom: {
    fontFamily: SERIF_FONT,
    fontSize: 17,
    fontWeight: '700',
    lineHeight: 19,
    color: '#FCE19B',
    letterSpacing: 0.8,
    marginTop: 1,
    textShadowColor: 'rgba(28, 0, 28, 0.72)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
    includeFontPadding: false,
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
