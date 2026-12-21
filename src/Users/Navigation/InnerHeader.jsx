import React, { useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import Svg, {
  Circle,
  Defs,
  Ellipse,
  G,
  LinearGradient,
  Path,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';
import ArrowLeftIcon from 'lucide-react-native/icons/arrow-left';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import PageContainer from '../Components/PageContainer';

const GOLD_ACTIVE = '#FFD86B';
const ORB_SIZE = 38;
const HEADER_HEIGHT = 64;
const BORDER_HEIGHT = 2.4;

function ActiveGlassOrb({ size = ORB_SIZE, active = true, idPrefix }) {
  const half = size / 2;
  const outerR = half - 0.8;
  const innerR = half - 1.8;
  const fillId = `${idPrefix}_fill`;
  const rimId = `${idPrefix}_rim`;
  const shineId = `${idPrefix}_shine`;
  const glowId = `${idPrefix}_glow`;

  return (
    <View pointerEvents="none" style={styles.orbBg}>
      <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <Defs>
          {active ? (
            <RadialGradient
              id={fillId}
              cx="50%"
              cy="28%"
              rx="62%"
              ry="68%"
              fx="50%"
              fy="24%"
            >
              <Stop offset="0%" stopColor="#85214F" stopOpacity="0.88" />
              <Stop offset="55%" stopColor="#4B0534" stopOpacity="0.82" />
              <Stop offset="100%" stopColor="#26001A" stopOpacity="0.92" />
            </RadialGradient>
          ) : (
            <RadialGradient
              id={fillId}
              cx="50%"
              cy="28%"
              rx="62%"
              ry="68%"
              fx="50%"
              fy="24%"
            >
              <Stop offset="0%" stopColor="#6D1252" stopOpacity="0.82" />
              <Stop offset="58%" stopColor="#3B032C" stopOpacity="0.78" />
              <Stop offset="100%" stopColor="#210017" stopOpacity="0.88" />
            </RadialGradient>
          )}

          {active ? (
            <LinearGradient id={rimId} x1="0%" y1="0%" x2="0%" y2="100%">
              <Stop offset="0%" stopColor="#FFD28A" stopOpacity="0.95" />
              <Stop offset="34%" stopColor="#C44F7A" stopOpacity="0.58" />
              <Stop offset="76%" stopColor="#5C1340" stopOpacity="0.24" />
              <Stop offset="100%" stopColor="#2B021E" stopOpacity="0.08" />
            </LinearGradient>
          ) : (
            <LinearGradient id={rimId} x1="0%" y1="0%" x2="0%" y2="100%">
              <Stop offset="0%" stopColor="#E677C7" stopOpacity="0.88" />
              <Stop offset="38%" stopColor="#922670" stopOpacity="0.48" />
              <Stop offset="78%" stopColor="#4B0A38" stopOpacity="0.2" />
              <Stop offset="100%" stopColor="#240019" stopOpacity="0.06" />
            </LinearGradient>
          )}

          <RadialGradient
            id={shineId}
            cx="50%"
            cy="14%"
            rx="48%"
            ry="34%"
            fx="50%"
            fy="10%"
          >
            <Stop
              offset="0%"
              stopColor={active ? '#FFE6BD' : '#FFB5EB'}
              stopOpacity={active ? '0.45' : '0.32'}
            />
            <Stop offset="100%" stopColor="#6B0A4E" stopOpacity="0" />
          </RadialGradient>

          <RadialGradient id={glowId} cx="50%" cy="50%" rx="50%" ry="50%">
            <Stop
              offset="68%"
              stopColor={active ? '#FFAE5C' : '#C7389A'}
              stopOpacity="0"
            />
            <Stop
              offset="100%"
              stopColor={active ? '#FF9C42' : '#B52C8B'}
              stopOpacity={active ? '0.26' : '0.16'}
            />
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
          strokeWidth={1.25}
        />
        <Path
          d={`M ${half - innerR * 0.56} ${half - innerR * 0.68} Q ${half} ${
            half - innerR * 1.04
          } ${half + innerR * 0.56} ${half - innerR * 0.68}`}
          fill="none"
          stroke={active ? '#FFF0CE' : '#FFD4F4'}
          strokeOpacity={active ? 0.68 : 0.45}
          strokeWidth={1}
          strokeLinecap="round"
        />
      </Svg>
    </View>
  );
}

function LeafCluster({ originX, originY, mirror = false, scale = 0.84 }) {
  const sx = mirror ? -scale : scale;
  const sy = scale;

  return (
    <G transform={`translate(${originX}, ${originY}) scale(${sx}, ${sy})`}>
      <Path
        d="M -2 6 C -8 -8 -6 -22 4 -34 C 10 -20 8 -5 -2 6 Z"
        fill="url(#innerLeafBright)"
        opacity={0.78}
      />
      <Path
        d="M -2 6 L 3 -28"
        stroke="#F6B2D8"
        strokeOpacity={0.38}
        strokeWidth={0.7}
      />
      <Path
        d="M 0 10 C 4 -4 14 -16 26 -24 C 24 -8 14 4 0 10 Z"
        fill="url(#innerLeafMid)"
        opacity={0.68}
      />
      <Path
        d="M 1 9 L 22 -19"
        stroke="#E98EC2"
        strokeOpacity={0.28}
        strokeWidth={0.65}
      />
      <Path
        d="M -4 -8 C -10 -24 -6 -38 2 -50 C 10 -36 8 -20 -4 -8 Z"
        fill="url(#innerLeafDeep)"
        opacity={0.55}
      />
      <Path
        d="M 6 12 C 14 2 26 -6 38 -8 C 32 6 18 14 6 12 Z"
        fill="url(#innerLeafDeep)"
        opacity={0.52}
      />
      <Path
        d="M -4 14 C 0 0 8 -14 14 -28 C 20 -12 12 4 -4 14 Z"
        fill="url(#innerLeafMid)"
        opacity={0.44}
      />
      <Path
        d="M 12 -4 C 18 -16 28 -26 40 -32 C 36 -18 26 -8 12 -4 Z"
        fill="url(#innerLeafDeep)"
        opacity={0.34}
      />
      <Path
        d="M -6 0 C -12 -14 -10 -26 -2 -38 C 4 -24 2 -10 -6 0 Z"
        fill="url(#innerLeafBright)"
        opacity={0.42}
      />
    </G>
  );
}

function HeaderBackground({ width, height }) {
  const leafScale = width < 350 ? 0.72 : 0.84;

  return (
    <Svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      pointerEvents="none"
      style={StyleSheet.absoluteFill}
    >
      <Defs>
        <LinearGradient id="innerWingBgGrad" x1="0%" y1="0%" x2="100%" y2="0%">
          <Stop offset="0%" stopColor="#720A55" />
          <Stop offset="16%" stopColor="#4F0539" />
          <Stop offset="38%" stopColor="#310023" />
          <Stop offset="50%" stopColor="#26001B" />
          <Stop offset="62%" stopColor="#310023" />
          <Stop offset="84%" stopColor="#4F0539" />
          <Stop offset="100%" stopColor="#720A55" />
        </LinearGradient>

        <LinearGradient id="innerWingVertShade" x1="0%" y1="0%" x2="0%" y2="100%">
          <Stop offset="0%" stopColor="#A61D7D" stopOpacity="0.34" />
          <Stop offset="35%" stopColor="#4D0537" stopOpacity="0.06" />
          <Stop offset="82%" stopColor="#1B0013" stopOpacity="0.48" />
          <Stop offset="100%" stopColor="#14000E" stopOpacity="0.72" />
        </LinearGradient>

        <RadialGradient id="innerLeftMagentaGlow" cx="12%" cy="62%" rx="28%" ry="70%">
          <Stop offset="0%" stopColor="#B81F85" stopOpacity="0.52" />
          <Stop offset="65%" stopColor="#6D0A4E" stopOpacity="0.14" />
          <Stop offset="100%" stopColor="#380028" stopOpacity="0" />
        </RadialGradient>

        <RadialGradient id="innerRightMagentaGlow" cx="88%" cy="62%" rx="28%" ry="70%">
          <Stop offset="0%" stopColor="#B81F85" stopOpacity="0.52" />
          <Stop offset="65%" stopColor="#6D0A4E" stopOpacity="0.14" />
          <Stop offset="100%" stopColor="#380028" stopOpacity="0" />
        </RadialGradient>

        <RadialGradient id="innerCenterGlow" cx="50%" cy="100%" rx="26%" ry="70%">
          <Stop offset="0%" stopColor="#D6268B" stopOpacity="0.42" />
          <Stop offset="55%" stopColor="#7B0C56" stopOpacity="0.16" />
          <Stop offset="100%" stopColor="#26001B" stopOpacity="0" />
        </RadialGradient>

        <LinearGradient id="innerSilkWave" x1="0%" y1="100%" x2="100%" y2="0%">
          <Stop offset="0%" stopColor="#E046A4" stopOpacity="0" />
          <Stop offset="45%" stopColor="#E046A4" stopOpacity="0.18" />
          <Stop offset="100%" stopColor="#FF8AD0" stopOpacity="0" />
        </LinearGradient>

        <LinearGradient id="innerGoldBorderGrad" x1="0%" y1="0%" x2="100%" y2="0%">
          <Stop offset="0%" stopColor="#D49526" />
          <Stop offset="8%" stopColor="#FFE89C" />
          <Stop offset="20%" stopColor="#C8871B" />
          <Stop offset="34%" stopColor="#FDE28A" />
          <Stop offset="46%" stopColor="#D69521" />
          <Stop offset="50%" stopColor="#FFF6C9" />
          <Stop offset="54%" stopColor="#D69521" />
          <Stop offset="66%" stopColor="#FDE28A" />
          <Stop offset="80%" stopColor="#C8871B" />
          <Stop offset="92%" stopColor="#FFE89C" />
          <Stop offset="100%" stopColor="#D49526" />
        </LinearGradient>

        <RadialGradient id="innerRimGlint" cx="50%" cy="50%" rx="50%" ry="50%">
          <Stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.92" />
          <Stop offset="38%" stopColor="#FFEAA6" stopOpacity="0.45" />
          <Stop offset="100%" stopColor="#FFD26A" stopOpacity="0" />
        </RadialGradient>

        <LinearGradient id="innerLeafBright" x1="0%" y1="0%" x2="100%" y2="100%">
          <Stop offset="0%" stopColor="#DF66AE" />
          <Stop offset="60%" stopColor="#9A1F69" />
          <Stop offset="100%" stopColor="#58083B" />
        </LinearGradient>

        <LinearGradient id="innerLeafMid" x1="0%" y1="0%" x2="100%" y2="100%">
          <Stop offset="0%" stopColor="#BA3884" />
          <Stop offset="100%" stopColor="#56093A" />
        </LinearGradient>

        <LinearGradient id="innerLeafDeep" x1="0%" y1="0%" x2="100%" y2="100%">
          <Stop offset="0%" stopColor="#911D63" />
          <Stop offset="100%" stopColor="#3E042B" />
        </LinearGradient>
      </Defs>

      <Rect x={0} y={0} width={width} height={height} fill="url(#innerWingBgGrad)" />
      <Rect x={0} y={0} width={width} height={height} fill="url(#innerLeftMagentaGlow)" />
      <Rect x={0} y={0} width={width} height={height} fill="url(#innerRightMagentaGlow)" />
      <Rect x={0} y={0} width={width} height={height} fill="url(#innerCenterGlow)" />
      <Path
        d={`M 0 ${height - 14} Q ${width * 0.25} ${height * 0.3} ${width * 0.5} ${
          height - 10
        } T ${width} ${height * 0.36} L ${width} ${height} L 0 ${height} Z`}
        fill="url(#innerSilkWave)"
      />
      <Rect x={0} y={0} width={width} height={height} fill="url(#innerWingVertShade)" />

      <LeafCluster originX={6} originY={height - 10} scale={leafScale} />
      <LeafCluster
        originX={width - 6}
        originY={height - 10}
        mirror
        scale={leafScale}
      />

      {/* Bottom dark bevel + metallic gold border matching UserBottomBar */}
      <Rect
        x={0}
        y={height - BORDER_HEIGHT - 1}
        width={width}
        height={3.4}
        fill="#1D0014"
        opacity={0.5}
      />
      <Rect
        x={0}
        y={height - BORDER_HEIGHT}
        width={width}
        height={BORDER_HEIGHT}
        fill="url(#innerGoldBorderGrad)"
      />
      <Rect
        x={0}
        y={height - BORDER_HEIGHT}
        width={width}
        height={0.65}
        fill="#FFF4BF"
        opacity={0.55}
      />
      <Ellipse cx={52} cy={height - 1} rx={18} ry={3} fill="url(#innerRimGlint)" />
      <Ellipse
        cx={width - 52}
        cy={height - 1}
        rx={18}
        ry={3}
        fill="url(#innerRimGlint)"
      />
    </Svg>
  );
}

export function InnerHeaderAction({
  label,
  count = 0,
  idPrefix = 'inner_hdr_action',
  disabled = false,
  active = true,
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
        <ActiveGlassOrb size={ORB_SIZE} active={active} idPrefix={idPrefix} />
        <View pointerEvents="none" style={styles.iconContent}>
          {children}
        </View>
        {count > 0 ? (
          <View className="absolute -right-0.5 -top-0.5 min-w-4 items-center rounded-full bg-secondary px-1">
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
  const { width: windowWidth } = useWindowDimensions();
  const [measuredWidth, setMeasuredWidth] = useState(0);
  const headerWidth = measuredWidth > 0 ? measuredWidth : Math.max(windowWidth, 300);
  const totalHeight = insets.top + HEADER_HEIGHT;

  const handleLayout = event => {
    const nextWidth = Math.round(event.nativeEvent.layout.width);
    if (nextWidth > 0 && Math.abs(nextWidth - measuredWidth) > 1) {
      setMeasuredWidth(nextWidth);
    }
  };

  return (
    <View
      onLayout={handleLayout}
      style={[
        styles.headerRoot,
        { height: totalHeight, marginTop: -insets.top },
      ]}
    >
      <HeaderBackground width={headerWidth} height={totalHeight} />
      <PageContainer
        style={{ paddingTop: insets.top }}
        className="min-h-[64px] flex-1 flex-row items-center"
      >
        <InnerHeaderAction
          label={backLabel}
          idPrefix="inner_hdr_back"
          active
          disabled={backDisabled}
          onPress={onBack}
        >
          <ArrowLeftIcon color={GOLD_ACTIVE} size={18} strokeWidth={2.2} />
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
    overflow: 'hidden',
    backgroundColor: '#310023',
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
