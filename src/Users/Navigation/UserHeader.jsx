import React from 'react';
import {
  Image,
  ImageBackground,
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
import ClipboardListIcon from 'lucide-react-native/icons/clipboard-list';
import SearchIcon from 'lucide-react-native/icons/search';
import UserRoundIcon from 'lucide-react-native/icons/user-round';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import PageContainer from '../Components/PageContainer';

const HEADER_WHITE = '#FFFFFF';
const ORB_SIZE = 38;

function ShiningOrb({ idPrefix }) {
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
      <Svg width={ORB_SIZE} height={ORB_SIZE} viewBox={`0 0 ${ORB_SIZE} ${ORB_SIZE}`}>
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

function HeaderAction({ label, count, idPrefix, onPress, children }) {
  return (
    <View style={styles.actionSlot}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={count > 0 ? `${label}, ${count} items` : label}
        onPress={onPress}
        className="h-full w-full items-center justify-center rounded-full active:opacity-75"
      >
        <ShiningOrb idPrefix={idPrefix} />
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

export default function UserHeader({
  user,
  onNavigate,
}) {
  const insets = useSafeAreaInsets();

  return (
    <ImageBackground
      source={require('../../Images/mobilebg.png')}
      resizeMode="cover"
      accessible={false}
      style={{ height: insets.top + 64, marginTop: -insets.top }}
      className="border-b border-[#D8A940]"
    >
      <PageContainer
        style={{ paddingTop: insets.top }}
        className="min-h-[64px] flex-1 flex-row items-center"
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Go to Fashion Hub home"
          onPress={() => onNavigate('Home')}
          className="min-w-0 flex-1 flex-row items-center"
        >
          <Image
            source={require('../../Images/logo.jpeg')}
            className="h-10 w-10 rounded-xl"
            resizeMode="cover"
            accessible={false}
          />
          <View className="ml-2 min-w-0 flex-1">
            <Text
              numberOfLines={1}
              className="font-serif text-[15px] font-extrabold text-white"
            >
              Fashion Hub
            </Text>
            <Text
              numberOfLines={1}
              className="font-serif text-[10px] font-semibold text-white"
            >
              &amp; Dress Studio
            </Text>
          </View>
        </Pressable>

        <View style={styles.actionsRow}>
          <HeaderAction
            label="Search products"
            idPrefix="hdr_search"
            onPress={() => onNavigate('Shop')}
          >
            <SearchIcon color={HEADER_WHITE} size={18} strokeWidth={2} />
          </HeaderAction>
          <HeaderAction
            label="My orders"
            idPrefix="hdr_orders"
            onPress={() => onNavigate('Account', { section: 'orders' })}
          >
            <ClipboardListIcon color={HEADER_WHITE} size={18} strokeWidth={2} />
          </HeaderAction>
          <HeaderAction
            label={user?.name || user?.username ? `My account, ${user.name || user.username}` : 'My account'}
            idPrefix="hdr_account"
            onPress={() => onNavigate('Account')}
          >
            {user?.name || user?.username ? (
              <Text style={styles.initialText}>
                {(user.name || user.username).trim().charAt(0).toUpperCase()}
              </Text>
            ) : (
              <UserRoundIcon color={HEADER_WHITE} size={18} strokeWidth={2} />
            )}
          </HeaderAction>
      </View>
      </PageContainer>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginLeft: 8,
  },
  actionSlot: {
    width: ORB_SIZE,
    height: ORB_SIZE,
    position: 'relative',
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
  initialText: {
    color: HEADER_WHITE,
    fontSize: 16,
    lineHeight: 20,
    fontWeight: '800',
    textAlign: 'center',
    includeFontPadding: false,
    textShadowColor: 'rgba(20, 0, 14, 0.7)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
});
