import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, {
  Defs,
  LinearGradient,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';
import { SkeletonBlock } from '../Components/Skeleton';

function FieldSkeleton({ isFirst = false, compact = false }) {
  return (
    <View
      style={
        isFirst
          ? styles.fieldFirst
          : compact
            ? styles.fieldGapCompact
            : styles.fieldGap
      }
    >
      <SkeletonBlock style={styles.labelBar} />
      <View style={styles.inputPill}>
        <SkeletonBlock style={styles.iconCircle} />
        <SkeletonBlock style={styles.inputBar} />
      </View>
    </View>
  );
}

export default function AuthSkeleton({ variant = 'login' }) {
  const isRegister = variant === 'register';

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        <Svg
          width="100%"
          height="100%"
          viewBox="0 0 400 860"
          preserveAspectRatio="xMidYMid slice"
        >
          <Defs>
            <LinearGradient id="fhSkelBase" x1="0%" y1="0%" x2="100%" y2="100%">
              <Stop offset="0%" stopColor="#FFFBFA" />
              <Stop offset="45%" stopColor="#FDF2F8" />
              <Stop offset="100%" stopColor="#F9ECFA" />
            </LinearGradient>
            <RadialGradient id="fhSkelTop" cx="50%" cy="13%" r="48%">
              <Stop offset="0%" stopColor="#F4D4F3" stopOpacity="0.58" />
              <Stop offset="55%" stopColor="#FDEBF2" stopOpacity="0.28" />
              <Stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
            </RadialGradient>
            <RadialGradient id="fhSkelLeft" cx="4%" cy="56%" r="54%">
              <Stop offset="0%" stopColor="#F0D0FA" stopOpacity="0.55" />
              <Stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
            </RadialGradient>
            <RadialGradient id="fhSkelBottom" cx="22%" cy="95%" r="50%">
              <Stop offset="0%" stopColor="#E9C7F6" stopOpacity="0.52" />
              <Stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
            </RadialGradient>
          </Defs>
          <Rect x="0" y="0" width="400" height="860" fill="url(#fhSkelBase)" />
          <Rect x="0" y="0" width="400" height="860" fill="url(#fhSkelTop)" />
          <Rect x="0" y="0" width="400" height="860" fill="url(#fhSkelLeft)" />
          <Rect x="0" y="0" width="400" height="860" fill="url(#fhSkelBottom)" />
        </Svg>
      </View>

      <ScrollView
        style={styles.flex}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View
          accessibilityRole="progressbar"
          accessibilityLabel={isRegister ? 'Loading registration' : 'Loading sign-in'}
          style={styles.container}
        >
          {/* Brand header skeleton matching AuthBrandHeader */}
          <View style={styles.header}>
            <View style={styles.logoFrame}>
              <SkeletonBlock style={styles.logoBlock} />
            </View>
            <SkeletonBlock style={styles.brandTitleBar} />
            <View style={styles.subtitleRow}>
              <View style={styles.goldLine} />
              <SkeletonBlock style={styles.subtitleBar} />
              <View style={styles.goldLine} />
            </View>
          </View>

          {/* Frosted gold-rimmed card skeleton */}
          <View style={styles.cardShadow}>
            <View style={styles.card}>
              {isRegister ? (
                <>
                  <FieldSkeleton isFirst compact />
                  <FieldSkeleton compact />
                  <FieldSkeleton compact />
                  <FieldSkeleton compact />
                  <FieldSkeleton compact />
                  <SkeletonBlock style={styles.hintBar} />
                  <SkeletonBlock style={styles.submitPill} />
                  <View style={styles.footerRow}>
                    <SkeletonBlock style={styles.footerBar} />
                  </View>
                </>
              ) : (
                <>
                  <FieldSkeleton isFirst />
                  <FieldSkeleton />

                  <View style={styles.rememberRow}>
                    <SkeletonBlock style={styles.checkboxBox} />
                    <SkeletonBlock style={styles.rememberBar} />
                  </View>

                  <SkeletonBlock style={styles.submitPill} />

                  <View style={styles.dividerRow}>
                    <View style={styles.dividerLine} />
                    <SkeletonBlock style={styles.dividerBar} />
                    <View style={styles.dividerLine} />
                  </View>

                  <View style={styles.socialRow}>
                    <View style={styles.googleCircle}>
                      <SkeletonBlock style={styles.googleInner} />
                    </View>
                  </View>

                  <View style={styles.footerRow}>
                    <SkeletonBlock style={styles.footerBar} />
                  </View>
                </>
              )}
            </View>
          </View>

          {!isRegister ? (
            <View style={styles.guestPill}>
              <SkeletonBlock style={styles.guestBar} />
            </View>
          ) : null}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#FFF9FB',
  },
  flex: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 32,
  },
  container: {
    width: '100%',
    maxWidth: 420,
    alignSelf: 'center',
  },
  header: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 8,
    paddingBottom: 6,
    marginBottom: 14,
  },
  logoFrame: {
    width: 108,
    height: 108,
    borderRadius: 26,
    borderWidth: 2,
    borderColor: 'rgba(218, 174, 96, 0.55)',
    overflow: 'hidden',
    backgroundColor: '#EBD7EB',
    shadowColor: '#8B4A96',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.16,
    shadowRadius: 14,
    elevation: 5,
  },
  logoBlock: {
    width: 108,
    height: 108,
    borderRadius: 24,
    backgroundColor: '#E3CBE4',
  },
  brandTitleBar: {
    marginTop: 12,
    width: 152,
    height: 28,
    borderRadius: 10,
    backgroundColor: '#E6D4E7',
  },
  subtitleRow: {
    marginTop: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  goldLine: {
    width: 58,
    height: 1.5,
    borderRadius: 1,
    backgroundColor: 'rgba(206, 152, 67, 0.35)',
  },
  subtitleBar: {
    marginHorizontal: 10,
    width: 96,
    height: 14,
    borderRadius: 7,
    backgroundColor: '#EADBE9',
  },
  cardShadow: {
    borderRadius: 34,
    backgroundColor: '#FCF6FD',
    shadowColor: '#8B4A96',
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.14,
    shadowRadius: 22,
    elevation: 8,
  },
  card: {
    borderRadius: 34,
    borderWidth: 1.6,
    borderColor: 'rgba(220, 170, 88, 0.62)',
    backgroundColor: 'rgba(255, 250, 254, 0.88)',
    paddingHorizontal: 22,
    paddingTop: 26,
    paddingBottom: 24,
  },
  fieldFirst: {
    marginTop: 0,
  },
  fieldGap: {
    marginTop: 18,
  },
  fieldGapCompact: {
    marginTop: 14,
  },
  labelBar: {
    marginLeft: 6,
    marginBottom: 7,
    width: 132,
    height: 13,
    borderRadius: 6,
    backgroundColor: '#E8DAE8',
  },
  inputPill: {
    height: 50,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 25,
    borderWidth: 1,
    borderColor: 'rgba(138, 102, 148, 0.32)',
    backgroundColor: 'rgba(255, 255, 255, 0.72)',
    paddingLeft: 5,
    paddingRight: 16,
  },
  iconCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    marginRight: 10,
    backgroundColor: '#EBDCEE',
  },
  inputBar: {
    flex: 1,
    height: 14,
    borderRadius: 7,
    backgroundColor: '#EEE2EE',
  },
  rememberRow: {
    marginTop: 16,
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 4,
  },
  checkboxBox: {
    width: 21,
    height: 21,
    borderRadius: 5,
    backgroundColor: '#E6D4E7',
  },
  rememberBar: {
    marginLeft: 10,
    width: 100,
    height: 14,
    borderRadius: 7,
    backgroundColor: '#E8DAE8',
  },
  hintBar: {
    marginTop: 12,
    marginLeft: 6,
    width: '82%',
    height: 11,
    borderRadius: 5,
    backgroundColor: '#ECE0EC',
  },
  submitPill: {
    marginTop: 18,
    width: '100%',
    height: 50,
    borderRadius: 25,
    backgroundColor: '#DFC4DF',
  },
  dividerRow: {
    marginTop: 22,
    flexDirection: 'row',
    alignItems: 'center',
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#DFC3E4',
  },
  dividerBar: {
    marginHorizontal: 14,
    width: 96,
    height: 13,
    borderRadius: 6,
    backgroundColor: '#E9DAE9',
  },
  socialRow: {
    marginTop: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  googleCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 1.5,
    borderColor: 'rgba(218, 174, 96, 0.55)',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  googleInner: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#EFE3EF',
  },
  footerRow: {
    marginTop: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footerBar: {
    width: 210,
    height: 14,
    borderRadius: 7,
    backgroundColor: '#E8D9E8',
  },
  guestPill: {
    marginTop: 16,
    alignSelf: 'center',
    height: 44,
    width: 196,
    borderRadius: 22,
    borderWidth: 1.2,
    borderColor: 'rgba(184, 134, 62, 0.4)',
    backgroundColor: 'rgba(255, 255, 255, 0.72)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  guestBar: {
    width: 124,
    height: 13,
    borderRadius: 6,
    backgroundColor: '#E7D7E8',
  },
});
