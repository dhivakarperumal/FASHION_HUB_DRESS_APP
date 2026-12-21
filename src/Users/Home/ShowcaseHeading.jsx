import React from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, {
  Defs,
  LinearGradient,
  Polygon,
  Rect,
  Stop,
} from 'react-native-svg';
import { colors } from '../../theme/colors';

function makeSafeId(value) {
  return String(value || 'heading')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '') || 'heading';
}

function GoldFlourish({ idPrefix, mirror = false }) {
  const gradId = `sh_fl_${idPrefix}_${mirror ? 'r' : 'l'}`;

  return (
    <View style={styles.flourishWrap} pointerEvents="none">
      <Svg width="100%" height={10} viewBox="0 0 80 10" preserveAspectRatio="none">
        <Defs>
          <LinearGradient
            id={gradId}
            x1={mirror ? '0%' : '100%'}
            y1="0%"
            x2={mirror ? '100%' : '0%'}
            y2="0%"
          >
            <Stop offset="0%" stopColor={colors.secondary} stopOpacity="0.9" />
            <Stop offset="55%" stopColor="#D8A940" stopOpacity="0.45" />
            <Stop offset="100%" stopColor={colors.secondary} stopOpacity="0" />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="4.5" width="80" height="1" fill={`url(#${gradId})`} />
      </Svg>
      <View
        style={[
          styles.diamondWrap,
          mirror ? styles.diamondLeft : styles.diamondRight,
        ]}
        pointerEvents="none"
      >
        <Svg width={7} height={7} viewBox="0 0 8 8">
          <Polygon points="4,0 8,4 4,8 0,4" fill="#D4A23E" />
        </Svg>
      </View>
    </View>
  );
}

export default function ShowcaseHeading({
  title,
  subtitle,
  actionLabel,
  onAction,
  compact = false,
}) {
  const safeId = makeSafeId(title);

  return (
    <View style={[styles.container, compact && styles.containerCompact]}>
      <View style={styles.titleRow}>
        <GoldFlourish idPrefix={safeId} />

        <View style={styles.titleBadge}>
          <Text
            accessibilityRole="header"
            numberOfLines={1}
            style={styles.title}
          >
            {title}
          </Text>
        </View>

        <GoldFlourish idPrefix={safeId} mirror />
      </View>

      {subtitle ? (
        <Text style={styles.subtitle}>{subtitle}</Text>
      ) : null}

      {actionLabel && onAction ? (
        <Pressable
          accessibilityRole="button"
          onPress={onAction}
          hitSlop={8}
          style={styles.actionBtn}
          className="active:opacity-70"
        >
          <Text style={styles.actionText}>{actionLabel} ›</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    marginBottom: 12,
  },
  containerCompact: {
    marginBottom: 10,
  },
  titleRow: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  flourishWrap: {
    flex: 1,
    height: 10,
    justifyContent: 'center',
    position: 'relative',
  },
  diamondWrap: {
    position: 'absolute',
    top: 1.5,
  },
  diamondRight: {
    right: -1,
  },
  diamondLeft: {
    left: -1,
  },
  titleBadge: {
    maxWidth: '72%',
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(201, 164, 92, 0.55)',
    backgroundColor: '#FBF2EB',
    paddingHorizontal: 14,
    paddingVertical: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontFamily: Platform.select({ ios: 'Georgia', android: 'serif' }),
    fontSize: 13.5,
    fontWeight: '700',
    letterSpacing: 0.45,
    color: '#4A1730',
    textAlign: 'center',
    includeFontPadding: false,
  },
  subtitle: {
    marginTop: 5,
    fontSize: 11,
    fontWeight: '500',
    lineHeight: 15,
    letterSpacing: 0.15,
    color: '#7A6670',
    textAlign: 'center',
    paddingHorizontal: 12,
  },
  actionBtn: {
    marginTop: 3,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  actionText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.primary,
    letterSpacing: 0.2,
  },
});
