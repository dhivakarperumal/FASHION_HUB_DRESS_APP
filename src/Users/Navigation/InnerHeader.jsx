import React from 'react';
import {
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Svg, {
  Circle,
  Defs,
  Ellipse,
  LinearGradient,
  Path,
  RadialGradient,
  Stop,
} from 'react-native-svg';
import ArrowLeftIcon from 'lucide-react-native/icons/arrow-left';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import PageContainer from '../Components/PageContainer';

const HEADER_WHITE = '#FFFFFF';
const ORB_SIZE = 38;
const HEADER_HEIGHT = 64;

function HeaderOrb({ idPrefix }) {
  const half = ORB_SIZE / 2;
  const outerR = half - 0.6;
  const innerR = half - 1.8;
  const fillId = `${idPrefix}_fill`;
  const rimId = `${idPrefix}_rim`;
  const shineId = `${idPrefix}_shine`;
  const glowId = `${idPrefix}_glow`;
  const glintId = `${idPrefix}_glint`;

  return (
    <View pointerEvents="none" style={styles.orbBg}>
      <Svg
        width={ORB_SIZE}
        height={ORB_SIZE}
        viewBox={`0 0 ${ORB_SIZE} ${ORB_SIZE}`}
      >
        <Defs>
          <RadialGradient
            id={fillId}
            cx="50%"
            cy="28%"
            rx="62%"
            ry="68%"
            fx="50%"
            fy="24%"
          >
            <Stop offset="0%" stopColor="#7A165C" stopOpacity="0.86" />
            <Stop offset="56%" stopColor="#3E032E" stopOpacity="0.82" />
            <Stop offset="100%" stopColor="#210017" stopOpacity="0.92" />
          </RadialGradient>

          <LinearGradient id={rimId} x1="0%" y1="0%" x2="0%" y2="100%">
            <Stop offset="0%" stopColor="#F08DD6" stopOpacity="0.95" />
            <Stop offset="32%" stopColor="#A62D80" stopOpacity="0.56" />
            <Stop offset="74%" stopColor="#520B3D" stopOpacity="0.24" />
            <Stop offset="100%" stopColor="#240019" stopOpacity="0.1" />
          </LinearGradient>

          <RadialGradient
            id={shineId}
            cx="50%"
            cy="14%"
            rx="48%"
            ry="34%"
            fx="50%"
            fy="10%"
          >
            <Stop offset="0%" stopColor="#FFD4F4" stopOpacity="0.42" />
            <Stop offset="100%" stopColor="#6B0A4E" stopOpacity="0" />
          </RadialGradient>

          <RadialGradient id={glowId} cx="50%" cy="50%" rx="50%" ry="50%">
            <Stop offset="66%" stopColor="#D648AC" stopOpacity="0" />
            <Stop offset="100%" stopColor="#C8389C" stopOpacity="0.24" />
          </RadialGradient>

          <RadialGradient id={glintId} cx="50%" cy="50%" rx="50%" ry="50%">
            <Stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.95" />
            <Stop offset="42%" stopColor="#FFDFF6" stopOpacity="0.45" />
            <Stop offset="100%" stopColor="#E677C7" stopOpacity="0" />
          </RadialGradient>
        </Defs>

        <Circle cx={half} cy={half} r={outerR} fill={`url(#${glowId})`} />
        <Circle cx={half} cy={half} r={innerR} fill={`url(#${fillId})`} />
        <Circle cx={half} cy={half} r={innerR} fill={`url(#${shineId})`} />
        <Circle
          cx={half}
          cy={half}
          r={innerR}
          fill="none"
          stroke={`url(#${rimId})`}
          strokeWidth={1.3}
        />
        <Path
          d={`M ${half - innerR * 0.56} ${half - innerR * 0.68} Q ${half} ${
            half - innerR * 1.04
          } ${half + innerR * 0.56} ${half - innerR * 0.68}`}
          fill="none"
          stroke="#FFE0F7"
          strokeOpacity={0.62}
          strokeWidth={1.1}
          strokeLinecap="round"
        />
        <Ellipse
          cx={half - innerR * 0.34}
          cy={half - innerR * 0.78}
          rx={4.5}
          ry={2}
          fill={`url(#${glintId})`}
        />
      </Svg>
    </View>
  );
}

export function InnerHeaderAction({
  label,
  count = 0,
  idPrefix,
  disabled = false,
  onPress,
  children,
}) {
  return (
    <View style={[styles.actionSlot, disabled && styles.actionDisabled]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={count > 0 ? `${label}, ${count} items` : label}
        accessibilityState={{ disabled }}
        disabled={disabled}
        onPress={onPress}
        hitSlop={6}
        className="h-full w-full items-center justify-center rounded-full active:opacity-75"
      >
        <HeaderOrb idPrefix={idPrefix} />
        <View pointerEvents="none" style={styles.iconContent}>
          {children}
        </View>
        {count > 0 ? (
          <View className="absolute right-0 top-0 min-w-4 items-center rounded-full bg-secondary px-1">
            <Text className="text-[9px] font-extrabold text-text">
              {count > 99 ? '99+' : count}
            </Text>
          </View>
        ) : null}
      </Pressable>
    </View>
  );
}

export default function InnerHeader({
  title,
  subtitle,
  onBack,
  backLabel = 'Go back',
  backDisabled = false,
  rightAction = null,
}) {
  const insets = useSafeAreaInsets();

  return (
    <View
      style={[
        styles.headerRoot,
        { height: insets.top + HEADER_HEIGHT, marginTop: -insets.top },
      ]}
      className="overflow-hidden border-b border-[#D8A940]"
    >
      <Image
        source={require('../../Images/mobilebg.png')}
        resizeMode="cover"
        accessible={false}
        style={StyleSheet.absoluteFill}
      />
      <PageContainer
        style={{ paddingTop: insets.top }}
        className="min-h-[64px] flex-1 flex-row items-center"
      >
        <InnerHeaderAction
          label={backLabel}
          idPrefix="inner_hdr_back"
          disabled={backDisabled}
          onPress={onBack}
        >
          <ArrowLeftIcon color={HEADER_WHITE} size={18} strokeWidth={2.2} />
        </InnerHeaderAction>

        <View className="ml-3 min-w-0 flex-1">
          <Text
            numberOfLines={1}
            accessibilityRole="header"
            className="font-serif text-[17px] font-extrabold text-white"
          >
            {title}
          </Text>
          {subtitle ? (
            <Text
              numberOfLines={1}
              className="mt-0.5 text-[11px] font-medium text-white/80"
            >
              {subtitle}
            </Text>
          ) : null}
        </View>

        {rightAction ? (
          <View className="ml-2 flex-row items-center gap-2">
            {rightAction}
          </View>
        ) : null}
      </PageContainer>
    </View>
  );
}

const styles = StyleSheet.create({
  headerRoot: {
    position: 'relative',
  },
  actionSlot: {
    width: ORB_SIZE,
    height: ORB_SIZE,
    position: 'relative',
  },
  actionDisabled: {
    opacity: 0.45,
  },
  orbBg: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: ORB_SIZE,
    height: ORB_SIZE,
  },
  iconContent: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: ORB_SIZE,
    height: ORB_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
