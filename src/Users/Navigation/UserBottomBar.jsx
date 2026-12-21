import React, { useMemo, useState } from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, {
  Circle,
  ClipPath,
  Defs,
  Ellipse,
  G,
  LinearGradient,
  Path,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';
import HeartIcon from 'lucide-react-native/icons/heart';
import HouseIcon from 'lucide-react-native/icons/house';
import ShoppingBagIcon from 'lucide-react-native/icons/shopping-bag';
import ShoppingCartIcon from 'lucide-react-native/icons/shopping-cart';

const MAX_BAR_WIDTH = 480;
const GOLD_ACTIVE = '#FFD86B';
const GOLD_ACTIVE_LIGHT = '#FFF0A8';
const ICON_INACTIVE = '#FFFFFF';

const LEFT_TABS = [
  { route: 'Home', label: 'Home', Icon: HouseIcon },
  { route: 'Shop', label: 'Shop', Icon: ShoppingBagIcon },
];

const RIGHT_TABS = [
  { route: 'Wishlist', label: 'Wishlist', Icon: HeartIcon },
  { route: 'More', label: 'More', Icon: null },
];

function CountBadge({ count, size = 'sm' }) {
  if (!count || count < 1) return null;

  return (
    <View
      style={[
        styles.badge,
        size === 'lg' ? styles.badgeLg : styles.badgeSm,
      ]}
    >
      <Text style={styles.badgeText}>{count > 99 ? '99+' : count}</Text>
    </View>
  );
}

function MoreDotsIcon({ color, size = 19 }) {
  const dotR = size * 0.11;
  const cy = size / 2;
  const gap = size * 0.31;

  return (
    <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      <Circle cx={size / 2 - gap} cy={cy} r={dotR} fill={color} />
      <Circle cx={size / 2} cy={cy} r={dotR} fill={color} />
      <Circle cx={size / 2 + gap} cy={cy} r={dotR} fill={color} />
    </Svg>
  );
}

function GlassOrb({ size, active, idPrefix }) {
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

function ActiveIndicatorGlow() {
  return (
    <View pointerEvents="none" style={styles.indicatorWrap}>
      <Svg width={44} height={10} viewBox="0 0 44 10">
        <Defs>
          <RadialGradient id="activeBarGlow" cx="50%" cy="50%" rx="50%" ry="50%">
            <Stop offset="0%" stopColor="#FFB83A" stopOpacity="0.72" />
            <Stop offset="55%" stopColor="#E67E1E" stopOpacity="0.28" />
            <Stop offset="100%" stopColor="#4A0034" stopOpacity="0" />
          </RadialGradient>
          <LinearGradient id="activeBarFill" x1="0%" y1="0%" x2="100%" y2="0%">
            <Stop offset="0%" stopColor="#FFC84F" />
            <Stop offset="50%" stopColor="#FFF0A6" />
            <Stop offset="100%" stopColor="#FFC84F" />
          </LinearGradient>
        </Defs>
        <Ellipse cx={22} cy={5} rx={20} ry={4.6} fill="url(#activeBarGlow)" />
        <Rect x={10} y={3.4} width={24} height={3} rx={1.5} fill="url(#activeBarFill)" />
      </Svg>
    </View>
  );
}

function LeafCluster({ originX, originY, mirror = false, scale = 1 }) {
  const sx = mirror ? -scale : scale;
  const sy = scale;

  return (
    <G transform={`translate(${originX}, ${originY}) scale(${sx}, ${sy})`}>
      <Path
        d="M -2 6 C -8 -8 -6 -22 4 -34 C 10 -20 8 -5 -2 6 Z"
        fill="url(#leafBright)"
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
        fill="url(#leafMid)"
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
        fill="url(#leafDeep)"
        opacity={0.55}
      />
      <Path
        d="M 6 12 C 14 2 26 -6 38 -8 C 32 6 18 14 6 12 Z"
        fill="url(#leafDeep)"
        opacity={0.52}
      />
      <Path
        d="M -4 14 C 0 0 8 -14 14 -28 C 20 -12 12 4 -4 14 Z"
        fill="url(#leafMid)"
        opacity={0.44}
      />
      <Path
        d="M 12 -4 C 18 -16 28 -26 40 -32 C 36 -18 26 -8 12 -4 Z"
        fill="url(#leafDeep)"
        opacity={0.34}
      />
      <Path
        d="M -6 0 C -12 -14 -10 -26 -2 -38 C 4 -24 2 -10 -6 0 Z"
        fill="url(#leafBright)"
        opacity={0.42}
      />
    </G>
  );
}

function SideTabItem({ route, label, Icon, selected, count, compact, orbSize, onNavigate }) {
  const iconColor = selected ? GOLD_ACTIVE : ICON_INACTIVE;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected }}
      onPress={() => onNavigate(route)}
      className="h-full flex-1 items-center justify-center active:opacity-75"
    >
      <View
        style={[
          styles.orbWrap,
          { width: orbSize, height: orbSize },
        ]}
      >
        <GlassOrb size={orbSize} active={selected} idPrefix={`orb_${route}`} />
        <View style={styles.iconCenter}>
          {route === 'More' ? (
            <MoreDotsIcon color={iconColor} size={compact ? 18 : 20} />
          ) : (
            <Icon
              color={iconColor}
              size={compact ? 16 : 18}
              strokeWidth={2}
            />
          )}
          <CountBadge count={count} />
        </View>
      </View>

      <Text
        numberOfLines={1}
        style={[
          styles.sideLabel,
          compact && styles.sideLabelCompact,
          { color: iconColor },
        ]}
      >
        {label}
      </Text>

      {selected ? <ActiveIndicatorGlow /> : <View style={styles.indicatorSpacer} />}
    </Pressable>
  );
}

export default function UserBottomBar({
  activeRoute,
  cartCount = 0,
  wishlistCount = 0,
  onNavigate,
}) {
  const insets = useSafeAreaInsets();
  const { width: windowWidth } = useWindowDimensions();
  const fallbackWidth = Math.min(Math.max(windowWidth - 16, 300), MAX_BAR_WIDTH);
  const [measuredWidth, setMeasuredWidth] = useState(0);
  const barWidth = measuredWidth > 0 ? measuredWidth : fallbackWidth;

  const cartSelected = activeRoute === 'Cart';

  const geo = useMemo(() => {
    const compact = barWidth < 350;
    const padX = 5;
    const wingTop = compact ? 18 : 20;
    const barH = compact ? 58 : 62;
    const wingBottom = wingTop + barH;
    const svgH = wingBottom + 5;
    const leftX = padX;
    const rightX = barWidth - padX;
    const r = compact ? 18 : 20;
    const cx = barWidth / 2;

    const cartOuterR = compact ? 33 : 35.5;
    const cartInnerR = cartOuterR - (compact ? 4.4 : 4.8);
    const cartCy = wingTop + (compact ? 19 : 20);
    const shoulderSpan = compact ? 18 : 22;

    const lxStart = cx - cartOuterR - shoulderSpan;
    const lxEnd = cx - cartOuterR + 4;
    const rxStart = cx + cartOuterR + shoulderSpan;
    const rxEnd = cx + cartOuterR - 4;
    const shoulderEndY = cartCy + 8;

    const wingPath = [
      `M ${leftX + r} ${wingTop}`,
      `L ${lxStart} ${wingTop}`,
      `C ${lxStart + shoulderSpan * 0.62} ${wingTop} ${lxEnd - shoulderSpan * 0.25} ${wingTop + 8} ${lxEnd} ${shoulderEndY}`,
      `Q ${cx} ${wingTop + barH * 0.78} ${rxEnd} ${shoulderEndY}`,
      `C ${rxEnd + shoulderSpan * 0.25} ${wingTop + 8} ${rxStart - shoulderSpan * 0.62} ${wingTop} ${rxStart} ${wingTop}`,
      `L ${rightX - r} ${wingTop}`,
      `A ${r} ${r} 0 0 1 ${rightX} ${wingTop + r}`,
      `L ${rightX} ${wingBottom - r}`,
      `A ${r} ${r} 0 0 1 ${rightX - r} ${wingBottom}`,
      `L ${leftX + r} ${wingBottom}`,
      `A ${r} ${r} 0 0 1 ${leftX} ${wingBottom - r}`,
      `L ${leftX} ${wingTop + r}`,
      `A ${r} ${r} 0 0 1 ${leftX + r} ${wingTop}`,
      'Z',
    ].join(' ');

    const saddlePath = [
      `M ${lxStart + 7} ${wingTop + 2}`,
      `C ${lxStart + shoulderSpan * 0.8} ${wingTop + 5} ${cx - cartOuterR - 5} ${cartCy - 2} ${cx - cartOuterR + 1} ${cartCy - 12}`,
      `A ${cartOuterR + 1} ${cartOuterR + 1} 0 0 1 ${cx + cartOuterR - 1} ${cartCy - 12}`,
      `C ${cx + cartOuterR + 5} ${cartCy - 2} ${rxStart - shoulderSpan * 0.8} ${wingTop + 5} ${rxStart - 7} ${wingTop + 2}`,
      `L ${rxEnd + 2} ${shoulderEndY + 7}`,
      `L ${lxEnd - 2} ${shoulderEndY + 7}`,
      'Z',
    ].join(' ');

    const orbSize = compact ? 33 : 36;
    const leafScale = compact ? 0.72 : 0.8;

    const wingEdgeInset = compact ? 10 : 12;
    const leftWingLeft = leftX + wingEdgeInset;
    const leftWingWidth = Math.max(88, cx - cartOuterR - 4 - leftWingLeft);
    const rightWingLeft = cx + cartOuterR + 4;
    const rightWingWidth = Math.max(88, rightX - wingEdgeInset - rightWingLeft);

    return {
      compact,
      barH,
      wingTop,
      wingBottom,
      svgH,
      leftX,
      rightX,
      r,
      cx,
      cartOuterR,
      cartInnerR,
      cartCy,
      wingPath,
      saddlePath,
      orbSize,
      leafScale,
      leftWingLeft,
      leftWingWidth,
      rightWingLeft,
      rightWingWidth,
    };
  }, [barWidth]);

  const handleLayout = event => {
    const nextWidth = Math.round(event.nativeEvent.layout.width);
    if (nextWidth > 0 && Math.abs(nextWidth - measuredWidth) > 1) {
      setMeasuredWidth(nextWidth);
    }
  };

  const cartLabelColor = cartSelected ? GOLD_ACTIVE_LIGHT : ICON_INACTIVE;

  const bottomOffset = Math.max(insets.bottom - 14, 2);

  return (
    <View
      pointerEvents="box-none"
      style={[
        styles.outerContainer,
        { paddingBottom: bottomOffset },
      ]}
    >
      <View
        onLayout={handleLayout}
        style={[
          styles.barShell,
          { width: fallbackWidth, height: geo.svgH },
        ]}
      >
        <Svg
          width={barWidth}
          height={geo.svgH}
          viewBox={`0 0 ${barWidth} ${geo.svgH}`}
          pointerEvents="none"
          style={StyleSheet.absoluteFill}
        >
          <Defs>
            <ClipPath id="clipWing">
              <Path d={geo.wingPath} />
            </ClipPath>

            <ClipPath id="clipCartInner">
              <Circle cx={geo.cx} cy={geo.cartCy} r={geo.cartInnerR} />
            </ClipPath>

            <LinearGradient id="wingBgGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <Stop offset="0%" stopColor="#720A55" />
              <Stop offset="16%" stopColor="#4F0539" />
              <Stop offset="38%" stopColor="#310023" />
              <Stop offset="50%" stopColor="#26001B" />
              <Stop offset="62%" stopColor="#310023" />
              <Stop offset="84%" stopColor="#4F0539" />
              <Stop offset="100%" stopColor="#720A55" />
            </LinearGradient>

            <LinearGradient id="wingVertShade" x1="0%" y1="0%" x2="0%" y2="100%">
              <Stop offset="0%" stopColor="#A61D7D" stopOpacity="0.34" />
              <Stop offset="35%" stopColor="#4D0537" stopOpacity="0.06" />
              <Stop offset="82%" stopColor="#1B0013" stopOpacity="0.48" />
              <Stop offset="100%" stopColor="#14000E" stopOpacity="0.72" />
            </LinearGradient>

            <RadialGradient id="leftMagentaGlow" cx="12%" cy="22%" rx="26%" ry="60%">
              <Stop offset="0%" stopColor="#B81F85" stopOpacity="0.52" />
              <Stop offset="65%" stopColor="#6D0A4E" stopOpacity="0.14" />
              <Stop offset="100%" stopColor="#380028" stopOpacity="0" />
            </RadialGradient>

            <RadialGradient id="rightMagentaGlow" cx="88%" cy="22%" rx="26%" ry="60%">
              <Stop offset="0%" stopColor="#B81F85" stopOpacity="0.52" />
              <Stop offset="65%" stopColor="#6D0A4E" stopOpacity="0.14" />
              <Stop offset="100%" stopColor="#380028" stopOpacity="0" />
            </RadialGradient>

            <RadialGradient id="bottomCenterGlow" cx="50%" cy="100%" rx="22%" ry="65%">
              <Stop offset="0%" stopColor="#D6268B" stopOpacity="0.48" />
              <Stop offset="55%" stopColor="#7B0C56" stopOpacity="0.18" />
              <Stop offset="100%" stopColor="#26001B" stopOpacity="0" />
            </RadialGradient>

            <LinearGradient id="silkWave" x1="0%" y1="100%" x2="100%" y2="0%">
              <Stop offset="0%" stopColor="#E046A4" stopOpacity="0" />
              <Stop offset="45%" stopColor="#E046A4" stopOpacity="0.18" />
              <Stop offset="100%" stopColor="#FF8AD0" stopOpacity="0" />
            </LinearGradient>

            <LinearGradient id="goldBorderGrad" x1="0%" y1="0%" x2="100%" y2="0%">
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

            <LinearGradient id="saddleGrad" x1="0%" y1="0%" x2="0%" y2="100%">
              <Stop offset="0%" stopColor="#FFF3C6" />
              <Stop offset="45%" stopColor="#F6CB66" />
              <Stop offset="100%" stopColor="#C98D22" />
            </LinearGradient>

            <LinearGradient id="goldRingOuter" x1="15%" y1="0%" x2="85%" y2="100%">
              <Stop offset="0%" stopColor="#FFF9D6" />
              <Stop offset="24%" stopColor="#F4C144" />
              <Stop offset="50%" stopColor="#BF7F14" />
              <Stop offset="76%" stopColor="#FFE38A" />
              <Stop offset="100%" stopColor="#B87611" />
            </LinearGradient>

            <LinearGradient id="goldRingInner" x1="0%" y1="0%" x2="0%" y2="100%">
              <Stop offset="0%" stopColor="#9A600B" />
              <Stop offset="50%" stopColor="#FFE591" />
              <Stop offset="100%" stopColor="#7C4706" />
            </LinearGradient>

            <RadialGradient
              id="cartDiscGrad"
              cx="50%"
              cy="32%"
              rx="66%"
              ry="70%"
              fx="50%"
              fy="26%"
            >
              <Stop offset="0%" stopColor="#94196E" />
              <Stop offset="44%" stopColor="#610747" />
              <Stop offset="82%" stopColor="#3B022B" />
              <Stop offset="100%" stopColor="#230019" />
            </RadialGradient>

            <RadialGradient id="cartDiscBottomGlow" cx="50%" cy="94%" rx="58%" ry="38%">
              <Stop offset="0%" stopColor="#CE2E91" stopOpacity="0.48" />
              <Stop offset="100%" stopColor="#3B022B" stopOpacity="0" />
            </RadialGradient>

            <RadialGradient id="bottomFlare" cx="50%" cy="50%" rx="50%" ry="50%">
              <Stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.98" />
              <Stop offset="24%" stopColor="#FFE996" stopOpacity="0.88" />
              <Stop offset="58%" stopColor="#F5A124" stopOpacity="0.34" />
              <Stop offset="100%" stopColor="#F5A124" stopOpacity="0" />
            </RadialGradient>

            <RadialGradient id="rimGlint" cx="50%" cy="50%" rx="50%" ry="50%">
              <Stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.92" />
              <Stop offset="38%" stopColor="#FFEAA6" stopOpacity="0.45" />
              <Stop offset="100%" stopColor="#FFD26A" stopOpacity="0" />
            </RadialGradient>

            <LinearGradient id="leafBright" x1="0%" y1="0%" x2="100%" y2="100%">
              <Stop offset="0%" stopColor="#DF66AE" />
              <Stop offset="60%" stopColor="#9A1F69" />
              <Stop offset="100%" stopColor="#58083B" />
            </LinearGradient>

            <LinearGradient id="leafMid" x1="0%" y1="0%" x2="100%" y2="100%">
              <Stop offset="0%" stopColor="#BA3884" />
              <Stop offset="100%" stopColor="#56093A" />
            </LinearGradient>

            <LinearGradient id="leafDeep" x1="0%" y1="0%" x2="100%" y2="100%">
              <Stop offset="0%" stopColor="#911D63" />
              <Stop offset="100%" stopColor="#3E042B" />
            </LinearGradient>
          </Defs>

          {/* Soft ambient shadow under the bar */}
          <Path
            d={geo.wingPath}
            fill="#2E001F"
            opacity={0.18}
            transform="translate(0, 4.5)"
          />
          <Circle
            cx={geo.cx}
            cy={geo.cartCy + 4}
            r={geo.cartOuterR + 1}
            fill="#2E001F"
            opacity={0.16}
          />

          {/* Seamless cream-gold cradle collar hugging the concave notches */}
          <Path
            d={geo.saddlePath}
            fill="url(#saddleGrad)"
            stroke="#FFF4CC"
            strokeWidth={0.75}
          />

          {/* Main wing body with rich royal plum gradients & botanical motifs */}
          <G clipPath="url(#clipWing)">
            <Rect
              x={geo.leftX}
              y={geo.wingTop}
              width={geo.rightX - geo.leftX}
              height={geo.barH}
              fill="url(#wingBgGrad)"
            />
            <Rect
              x={geo.leftX}
              y={geo.wingTop}
              width={geo.rightX - geo.leftX}
              height={geo.barH}
              fill="url(#leftMagentaGlow)"
            />
            <Rect
              x={geo.leftX}
              y={geo.wingTop}
              width={geo.rightX - geo.leftX}
              height={geo.barH}
              fill="url(#rightMagentaGlow)"
            />
            <Rect
              x={geo.leftX}
              y={geo.wingTop}
              width={geo.rightX - geo.leftX}
              height={geo.barH}
              fill="url(#bottomCenterGlow)"
            />
            <Path
              d={`M ${geo.leftX} ${geo.wingBottom - 14} Q ${barWidth * 0.25} ${
                geo.wingTop + 14
              } ${barWidth * 0.5} ${geo.wingBottom - 8} T ${geo.rightX} ${
                geo.wingTop + 20
              } L ${geo.rightX} ${geo.wingBottom} L ${geo.leftX} ${geo.wingBottom} Z`}
              fill="url(#silkWave)"
            />
            <Rect
              x={geo.leftX}
              y={geo.wingTop}
              width={geo.rightX - geo.leftX}
              height={geo.barH}
              fill="url(#wingVertShade)"
            />

            <LeafCluster
              originX={geo.leftX + 8}
              originY={geo.wingBottom - 9}
              scale={geo.leafScale}
            />
            <LeafCluster
              originX={geo.rightX - 8}
              originY={geo.wingBottom - 9}
              mirror
              scale={geo.leafScale}
            />
          </G>

          {/* Subtle dark plum inner bevel stroke */}
          <Path
            d={geo.wingPath}
            fill="none"
            stroke="#1D0014"
            strokeOpacity={0.55}
            strokeWidth={3.6}
          />

          {/* Outer metallic gold wing rim */}
          <Path
            d={geo.wingPath}
            fill="none"
            stroke="url(#goldBorderGrad)"
            strokeWidth={2.4}
            strokeLinejoin="round"
          />

          {/* Thin crisp inner champagne highlight on gold rim */}
          <Path
            d={geo.wingPath}
            fill="none"
            stroke="#FFF4BF"
            strokeOpacity={0.55}
            strokeWidth={0.65}
          />

          {/* Specular lens glints along the gold border */}
          <Ellipse cx={geo.cx} cy={geo.wingBottom} rx={32} ry={7} fill="url(#bottomFlare)" />
          <Ellipse
            cx={geo.leftX + geo.r + 30}
            cy={geo.wingTop + 0.5}
            rx={16}
            ry={3.2}
            fill="url(#rimGlint)"
          />
          <Ellipse
            cx={geo.rightX - geo.r - 30}
            cy={geo.wingTop + 0.5}
            rx={16}
            ry={3.2}
            fill="url(#rimGlint)"
          />
          <Ellipse
            cx={geo.leftX + geo.r + 18}
            cy={geo.wingBottom - 0.5}
            rx={14}
            ry={3.2}
            fill="url(#rimGlint)"
          />
          <Ellipse
            cx={geo.rightX - geo.r - 18}
            cy={geo.wingBottom - 0.5}
            rx={14}
            ry={3.2}
            fill="url(#rimGlint)"
          />

          {/* Soft shadow cast by raised Cart medallion onto the bar */}
          <Circle
            cx={geo.cx}
            cy={geo.cartCy + 3}
            r={geo.cartOuterR + 0.8}
            fill="#14000E"
            opacity={0.42}
          />

          {/* Center Cart medallion outer cream-gold halo */}
          <Circle
            cx={geo.cx}
            cy={geo.cartCy}
            r={geo.cartOuterR + 0.7}
            fill="none"
            stroke={cartSelected ? '#FFF4B8' : '#FFE7A0'}
            strokeOpacity={cartSelected ? 0.95 : 0.72}
            strokeWidth={1.1}
          />

          {/* Bevelled thick metallic gold bezel */}
          <Circle
            cx={geo.cx}
            cy={geo.cartCy}
            r={geo.cartOuterR}
            fill="url(#goldRingOuter)"
          />
          <Circle
            cx={geo.cx}
            cy={geo.cartCy}
            r={geo.cartInnerR + 1.2}
            fill="none"
            stroke="url(#goldRingInner)"
            strokeWidth={1.15}
          />

          {/* Inner glossy royal plum Cart disc */}
          <Circle
            cx={geo.cx}
            cy={geo.cartCy}
            r={geo.cartInnerR}
            fill="url(#cartDiscGrad)"
          />
          <Circle
            cx={geo.cx}
            cy={geo.cartCy}
            r={geo.cartInnerR}
            fill="url(#cartDiscBottomGlow)"
          />

          {/* Subtle glossy curved reflection inside the top edge of Cart disc */}
          <G clipPath="url(#clipCartInner)">
            <Path
              d={`M ${geo.cx - geo.cartInnerR * 0.78} ${geo.cartCy - geo.cartInnerR * 0.45} Q ${
                geo.cx
              } ${geo.cartCy - geo.cartInnerR * 1.18} ${
                geo.cx + geo.cartInnerR * 0.78
              } ${geo.cartCy - geo.cartInnerR * 0.45}`}
              fill="none"
              stroke={cartSelected ? '#FFE9A8' : '#F49BD4'}
              strokeOpacity={cartSelected ? 0.52 : 0.34}
              strokeWidth={1.4}
              strokeLinecap="round"
            />
            <Ellipse
              cx={geo.cx}
              cy={geo.cartCy - geo.cartInnerR * 0.74}
              rx={geo.cartInnerR * 0.54}
              ry={geo.cartInnerR * 0.28}
              fill="#D44AA0"
              opacity={0.14}
            />
          </G>

          {/* Specular glints on the Cart gold bezel */}
          <Ellipse
            cx={geo.cx - geo.cartOuterR * 0.48}
            cy={geo.cartCy - geo.cartOuterR * 0.78}
            rx={9.5}
            ry={3.4}
            fill="url(#rimGlint)"
          />
          <Ellipse
            cx={geo.cx}
            cy={geo.cartCy + geo.cartOuterR - 0.8}
            rx={12}
            ry={3.8}
            fill="url(#bottomFlare)"
          />
        </Svg>

        {/* Left wing tabs (Home, Shop) inside a positioned View row */}
        <View
          style={[
            styles.wingRow,
            {
              left: geo.leftWingLeft,
              top: geo.wingTop + 1,
              width: geo.leftWingWidth,
              height: geo.barH - 2,
            },
          ]}
        >
          {LEFT_TABS.map(({ route, label, Icon }) => (
            <SideTabItem
              key={route}
              route={route}
              label={label}
              Icon={Icon}
              selected={activeRoute === route}
              count={0}
              compact={geo.compact}
              orbSize={geo.orbSize}
              onNavigate={onNavigate}
            />
          ))}
        </View>

        {/* Right wing tabs (Wishlist, More) inside a positioned View row */}
        <View
          style={[
            styles.wingRow,
            {
              left: geo.rightWingLeft,
              top: geo.wingTop + 1,
              width: geo.rightWingWidth,
              height: geo.barH - 2,
            },
          ]}
        >
          {RIGHT_TABS.map(({ route, label, Icon }) => {
            const selected =
              route === 'More'
                ? ['More', 'Account'].includes(activeRoute)
                : activeRoute === route;
            return (
              <SideTabItem
                key={route}
                route={route}
                label={label}
                Icon={Icon}
                selected={selected}
                count={route === 'Wishlist' ? wishlistCount : 0}
                compact={geo.compact}
                orbSize={geo.orbSize}
                onNavigate={onNavigate}
              />
            );
          })}
        </View>

        {/* Center raised Cart button inside a positioned View */}
        <View
          style={[
            styles.cartHitArea,
            {
              left: geo.cx - geo.cartInnerR,
              top: geo.cartCy - geo.cartInnerR,
              width: geo.cartInnerR * 2,
              height: geo.cartInnerR * 2,
              borderRadius: geo.cartInnerR,
            },
          ]}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Cart"
            accessibilityState={{ selected: cartSelected }}
            onPress={() => onNavigate('Cart')}
            className="h-full w-full items-center justify-center pt-0.5 active:opacity-80"
          >
            <View style={styles.cartIconWrap}>
              <ShoppingCartIcon
                color={cartLabelColor}
                size={geo.compact ? 22 : 25}
                strokeWidth={2}
              />
              <CountBadge count={cartCount} size="lg" />
            </View>
            <Text
              numberOfLines={1}
              style={[
                styles.cartLabel,
                geo.compact && styles.cartLabelCompact,
                { color: cartLabelColor },
              ]}
            >
              Cart
            </Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outerContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    zIndex: 50,
    alignItems: 'center',
    paddingHorizontal: 8,
  },
  barShell: {
    position: 'relative',
    ...Platform.select({
      ios: {
        shadowColor: '#3A0028',
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.25,
        shadowRadius: 12,
      },
    }),
  },
  wingRow: {
    position: 'absolute',
    flexDirection: 'row',
    alignItems: 'center',
  },
  cartHitArea: {
    position: 'absolute',
    overflow: 'hidden',
  },
  orbWrap: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  orbBg: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  iconCenter: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  sideLabel: {
    marginTop: -4,
    fontSize: 10.5,
    fontWeight: '600',
    letterSpacing: 0.15,
    includeFontPadding: false,
    textShadowColor: 'rgba(20, 0, 14, 0.75)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  sideLabelCompact: {
    fontSize: 10,
    marginTop: -3,
  },
  indicatorWrap: {
    height: 8,
    width: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -1,
  },
  indicatorSpacer: {
    height: 8,
    marginTop: -1,
  },
  cartIconWrap: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cartLabel: {
    marginTop: 1,
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.15,
    includeFontPadding: false,
    textShadowColor: 'rgba(20, 0, 14, 0.65)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  cartLabelCompact: {
    fontSize: 10.5,
  },
  badge: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 999,
    backgroundColor: '#FFD66B',
    borderWidth: 1,
    borderColor: '#4A0034',
    paddingHorizontal: 3,
  },
  badgeSm: {
    right: -9,
    top: -6,
    minWidth: 15,
    height: 15,
  },
  badgeLg: {
    right: -9,
    top: -5,
    minWidth: 16,
    height: 16,
  },
  badgeText: {
    color: '#3B0029',
    fontSize: 8.5,
    fontWeight: '800',
    includeFontPadding: false,
  },
});
