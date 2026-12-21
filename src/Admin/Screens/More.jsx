import React, { useState } from 'react';
import {
  ImageBackground,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import BoxesIcon from 'lucide-react-native/icons/boxes';
import ChartNoAxesColumnIcon from 'lucide-react-native/icons/chart-no-axes-column';
import ChevronRightIcon from 'lucide-react-native/icons/chevron-right';
import ImageIcon from 'lucide-react-native/icons/image';
import MessageSquareIcon from 'lucide-react-native/icons/message-square';
import SettingsIcon from 'lucide-react-native/icons/settings-2';
import SparklesIcon from 'lucide-react-native/icons/sparkles';
import TagIcon from 'lucide-react-native/icons/tag';
import TagsIcon from 'lucide-react-native/icons/tags';
import TicketIcon from 'lucide-react-native/icons/ticket';
import UserIcon from 'lucide-react-native/icons/user-round';
import VideoIcon from 'lucide-react-native/icons/video';
import { colors } from '../../theme/colors';

const SECTIONS = [
  {
    title: 'STORE & CATALOG',
    tone: 'plum',
    items: [
      {
        label: 'Customers',
        subtitle: 'Shoppers, contacts & orders',
        destination: 'Customers',
        icon: 'customer',
      },
      {
        label: 'Categories',
        subtitle: 'Organize dress collections',
        destination: 'Categories',
        icon: 'categories',
      },
      {
        label: 'Stock',
        subtitle: 'Inventory & low-stock alerts',
        destination: 'Stock',
        icon: 'stock',
      },
    ],
  },
  {
    title: 'MARKETING & OFFERS',
    tone: 'gold',
    items: [
      {
        label: 'Top Tag Offers',
        subtitle: 'Header promo announcements',
        destination: 'TopTagOffers',
        icon: 'offers',
      },
      {
        label: 'Banner Management',
        subtitle: 'Hero & seasonal sale banners',
        destination: 'BannerManagement',
        icon: 'banners',
      },
      {
        label: 'Coupons',
        subtitle: 'Discount codes & rules',
        destination: 'Coupons',
        icon: 'coupons',
      },
      {
        label: 'Video Management',
        subtitle: 'Showcase reels & thumbnails',
        destination: 'VideoManagement',
        icon: 'videos',
      },
    ],
  },
  {
    title: 'INSIGHTS & SYSTEM',
    tone: 'aubergine',
    items: [
      {
        label: 'Reports',
        subtitle: 'Revenue & sales analytics',
        destination: 'Reports',
        icon: 'reports',
      },
      {
        label: 'Reviews',
        subtitle: 'Customer ratings & replies',
        destination: 'Reviews',
        icon: 'reviews',
      },
      {
        label: 'Settings',
        subtitle: 'Store preferences & options',
        destination: 'Settings',
        icon: 'settings',
      },
    ],
  },
];

const ICONS = {
  customer: UserIcon,
  categories: TagsIcon,
  stock: BoxesIcon,
  offers: TagIcon,
  banners: ImageIcon,
  coupons: TicketIcon,
  videos: VideoIcon,
  reports: ChartNoAxesColumnIcon,
  reviews: MessageSquareIcon,
  settings: SettingsIcon,
};

function MoreHero({ totalTools }) {
  return (
    <View style={styles.heroShadow}>
      <View style={styles.heroInner}>
        <ImageBackground
          source={require('../../Images/mobilebg.png')}
          resizeMode="cover"
          style={styles.heroBackground}
        >
          <View pointerEvents="none" style={styles.heroOverlay} />
          <Svg
            pointerEvents="none"
            width="100%"
            height="100%"
            style={StyleSheet.absoluteFill}
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
          >
            <Defs>
              <LinearGradient id="moreGoldSheen" x1="0%" y1="0%" x2="100%" y2="100%">
                <Stop offset="0%" stopColor="#FFE8AD" stopOpacity="0.16" />
                <Stop offset="50%" stopColor="#C9A45C" stopOpacity="0.04" />
                <Stop offset="100%" stopColor="#2A0B1B" stopOpacity="0" />
              </LinearGradient>
            </Defs>
            <Rect x="0" y="0" width="100" height="100" fill="url(#moreGoldSheen)" />
          </Svg>
          <Svg
            pointerEvents="none"
            width={124}
            height={104}
            style={styles.heroArcSvg}
            viewBox="0 0 124 104"
          >
            <Circle
              cx="112"
              cy="10"
              r="54"
              fill="none"
              stroke="#F4DDA7"
              strokeOpacity="0.18"
              strokeWidth="1.2"
            />
            <Circle
              cx="112"
              cy="10"
              r="34"
              fill="none"
              stroke="#F4DDA7"
              strokeOpacity="0.12"
              strokeWidth="1"
            />
          </Svg>

          <View style={styles.heroContent}>
            <View style={styles.heroIconWrap}>
              <SparklesIcon color="#FFE8AD" size={20} strokeWidth={1.9} />
            </View>

            <View style={styles.heroCopy}>
              <Text numberOfLines={1} style={styles.heroEyebrow}>
                STUDIO MANAGEMENT
              </Text>
              <Text numberOfLines={1} style={styles.heroTitle}>
                Store Tools
              </Text>
              <Text numberOfLines={1} style={styles.heroSubtitle}>
                Catalog, offers &amp; insights
              </Text>
            </View>

            <View style={styles.heroCountBadge}>
              <Text style={styles.heroCountValue}>{totalTools}</Text>
              <Text style={styles.heroCountLabel}>TOOLS</Text>
            </View>
          </View>
        </ImageBackground>
      </View>
    </View>
  );
}

function MoreRow({ item, tone, onPress }) {
  const Icon = ICONS[item.icon];
  const [pressed, setPressed] = useState(false);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={item.label}
      accessibilityHint={item.subtitle}
      onPress={onPress}
      onPressIn={() => setPressed(true)}
      onPressOut={() => setPressed(false)}
      android_ripple={tone.ripple}
      style={pressed ? [styles.row, tone.rowPressed] : styles.row}
    >
      <View style={[styles.iconTile, tone.iconTile]}>
        <Icon color={tone.iconColor} size={20} strokeWidth={1.9} />
      </View>

      <View style={styles.rowCopy}>
        <Text numberOfLines={1} style={styles.rowTitle}>
          {item.label}
        </Text>
        <Text numberOfLines={1} style={styles.rowSubtitle}>
          {item.subtitle}
        </Text>
      </View>

      <View style={[styles.chevronBadge, tone.chevronBadge]}>
        <ChevronRightIcon color={tone.chevronColor} size={15} strokeWidth={2.3} />
      </View>
    </Pressable>
  );
}

export default function More({ onNavigate }) {
  const totalTools = SECTIONS.reduce(
    (count, section) => count + section.items.length,
    0,
  );

  return (
    <View style={styles.container}>
      <MoreHero totalTools={totalTools} />

      {SECTIONS.map(section => {
        const tone = TONES[section.tone] || TONES.plum;

        return (
          <View key={section.title} style={styles.section}>
            <View style={styles.sectionHeader}>
              <View style={styles.sectionHeading}>
                <View style={[styles.sectionBar, tone.sectionBar]} />
                <Text style={[styles.sectionTitle, tone.sectionTitle]}>
                  {section.title}
                </Text>
              </View>
              <View style={[styles.sectionCount, tone.sectionCount]}>
                <Text style={[styles.sectionCountText, tone.sectionCountText]}>
                  {section.items.length} modules
                </Text>
              </View>
            </View>

            <View style={styles.groupCardShadow}>
              <View style={styles.groupCardInner}>
                {section.items.map((item, index) => (
                  <View key={item.destination}>
                    <MoreRow
                      item={item}
                      tone={tone}
                      onPress={() => onNavigate?.(item.destination)}
                    />
                    {index < section.items.length - 1 ? (
                      <View style={styles.rowDivider} />
                    ) : null}
                  </View>
                ))}
              </View>
            </View>
          </View>
        );
      })}

      <View style={styles.footer}>
        <View style={styles.footerLine} />
        <View style={styles.footerDot} />
        <Text style={styles.footerText}>FASHION HUB STUDIO</Text>
        <View style={styles.footerDot} />
        <View style={styles.footerLine} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    paddingBottom: 8,
  },
  heroShadow: {
    borderRadius: 22,
    backgroundColor: colors['primary-dark'],
    shadowColor: '#2A0B1B',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 6,
    marginBottom: 20,
  },
  heroInner: {
    borderRadius: 22,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(201, 164, 92, 0.58)',
  },
  heroBackground: {
    minHeight: 88,
    justifyContent: 'center',
  },
  heroOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(34, 8, 22, 0.5)',
  },
  heroArcSvg: {
    position: 'absolute',
    top: 0,
    right: 0,
  },
  heroContent: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 15,
  },
  heroIconWrap: {
    width: 42,
    height: 42,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(244, 221, 167, 0.42)',
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
  },
  heroCopy: {
    flex: 1,
    minWidth: 0,
    marginLeft: 12,
    marginRight: 10,
  },
  heroEyebrow: {
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 1.25,
    color: '#F4DDA7',
  },
  heroTitle: {
    marginTop: 2,
    fontSize: 19,
    fontWeight: '800',
    lineHeight: 23,
    letterSpacing: -0.3,
    color: '#FFFFFF',
  },
  heroSubtitle: {
    marginTop: 2,
    fontSize: 11.5,
    fontWeight: '500',
    lineHeight: 15,
    color: 'rgba(255, 255, 255, 0.8)',
  },
  heroCountBadge: {
    minWidth: 50,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 13,
    borderWidth: 1,
    borderColor: 'rgba(244, 221, 167, 0.36)',
    backgroundColor: 'rgba(42, 11, 27, 0.48)',
    paddingHorizontal: 9,
    paddingVertical: 6,
  },
  heroCountValue: {
    fontSize: 14,
    fontWeight: '900',
    lineHeight: 16,
    color: '#FFE8AD',
  },
  heroCountLabel: {
    marginTop: 2,
    fontSize: 8.5,
    fontWeight: '700',
    letterSpacing: 0.8,
    color: '#F4DDA7',
  },
  section: {
    marginBottom: 18,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
    marginBottom: 9,
  },
  sectionHeading: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  sectionBar: {
    width: 3,
    height: 13,
    borderRadius: 2,
    marginRight: 8,
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.1,
  },
  sectionCount: {
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 9,
    paddingVertical: 3,
  },
  sectionCountText: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  groupCardShadow: {
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#EADCD5',
    backgroundColor: colors.surface,
    shadowColor: '#4A1730',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 2,
  },
  groupCardInner: {
    borderRadius: 19,
    overflow: 'hidden',
    backgroundColor: colors.surface,
  },
  row: {
    minHeight: 68,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: colors.surface,
  },
  iconTile: {
    width: 44,
    height: 44,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  rowCopy: {
    flex: 1,
    minWidth: 0,
    marginLeft: 12,
    marginRight: 10,
  },
  rowTitle: {
    fontSize: 14.5,
    fontWeight: '700',
    lineHeight: 19,
    letterSpacing: -0.15,
    color: colors.text,
  },
  rowSubtitle: {
    marginTop: 2,
    fontSize: 11.5,
    fontWeight: '400',
    lineHeight: 15,
    color: colors.muted,
  },
  chevronBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  rowDivider: {
    height: StyleSheet.hairlineWidth,
    marginLeft: 70,
    marginRight: 14,
    backgroundColor: '#E9DDD7',
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
    paddingTop: 2,
    paddingBottom: 6,
  },
  footerLine: {
    height: StyleSheet.hairlineWidth,
    width: 28,
    backgroundColor: '#DCC8BE',
  },
  footerDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.secondary,
    marginHorizontal: 10,
  },
  footerText: {
    fontSize: 9.5,
    fontWeight: '700',
    letterSpacing: 1.4,
    color: colors.muted,
  },
  plumBar: { backgroundColor: colors.primary },
  plumTitle: { color: colors.primary },
  plumCount: { backgroundColor: '#F8EDF2', borderColor: '#EBD6DF' },
  plumCountText: { color: colors.primary },
  plumIconTile: { backgroundColor: '#F8EDF2', borderColor: '#EBD6DF' },
  plumChevron: { backgroundColor: '#FAF3F6', borderColor: '#EEDCE4' },
  plumPressed: { backgroundColor: '#FBF4F7' },
  goldBar: { backgroundColor: colors.secondary },
  goldTitle: { color: colors['secondary-dark'] },
  goldCount: { backgroundColor: '#FBF4E4', borderColor: '#ECDCBA' },
  goldCountText: { color: colors['secondary-dark'] },
  goldIconTile: { backgroundColor: '#FBF4E4', borderColor: '#ECDCBA' },
  goldChevron: { backgroundColor: '#FCF7EC', borderColor: '#EFE2C5' },
  goldPressed: { backgroundColor: '#FDF8EC' },
  aubergineBar: { backgroundColor: colors['primary-dark'] },
  aubergineTitle: { color: colors['primary-dark'] },
  aubergineCount: { backgroundColor: '#F3ECEF', borderColor: '#E2D5DB' },
  aubergineCountText: { color: colors['primary-dark'] },
  aubergineIconTile: { backgroundColor: '#F3ECEF', borderColor: '#E2D5DB' },
  aubergineChevron: { backgroundColor: '#F7F2F4', borderColor: '#E6DCE0' },
  auberginePressed: { backgroundColor: '#F8F3F5' },
});

const TONES = {
  plum: {
    sectionBar: styles.plumBar,
    sectionTitle: styles.plumTitle,
    sectionCount: styles.plumCount,
    sectionCountText: styles.plumCountText,
    iconTile: styles.plumIconTile,
    iconColor: colors.primary,
    chevronBadge: styles.plumChevron,
    chevronColor: colors.primary,
    rowPressed: styles.plumPressed,
    ripple: { color: 'rgba(122, 40, 78, 0.08)' },
  },
  gold: {
    sectionBar: styles.goldBar,
    sectionTitle: styles.goldTitle,
    sectionCount: styles.goldCount,
    sectionCountText: styles.goldCountText,
    iconTile: styles.goldIconTile,
    iconColor: '#8E6A26',
    chevronBadge: styles.goldChevron,
    chevronColor: colors['secondary-dark'],
    rowPressed: styles.goldPressed,
    ripple: { color: 'rgba(201, 164, 92, 0.14)' },
  },
  aubergine: {
    sectionBar: styles.aubergineBar,
    sectionTitle: styles.aubergineTitle,
    sectionCount: styles.aubergineCount,
    sectionCountText: styles.aubergineCountText,
    iconTile: styles.aubergineIconTile,
    iconColor: colors['primary-dark'],
    chevronBadge: styles.aubergineChevron,
    chevronColor: colors['primary-dark'],
    rowPressed: styles.auberginePressed,
    ripple: { color: 'rgba(74, 23, 48, 0.08)' },
  },
};
