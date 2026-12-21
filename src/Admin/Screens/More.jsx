import React from 'react';
import { Pressable, Text, View } from 'react-native';
import ArrowUpRightIcon from 'lucide-react-native/icons/arrow-up-right';
import BoxesIcon from 'lucide-react-native/icons/boxes';
import ChartNoAxesColumnIcon from 'lucide-react-native/icons/chart-no-axes-column';
import ImageIcon from 'lucide-react-native/icons/image';
import MessageSquareIcon from 'lucide-react-native/icons/message-square';
import SettingsIcon from 'lucide-react-native/icons/settings-2';
import TagIcon from 'lucide-react-native/icons/tag';
import TagsIcon from 'lucide-react-native/icons/tags';
import TicketIcon from 'lucide-react-native/icons/ticket';
import UserIcon from 'lucide-react-native/icons/user-round';
import VideoIcon from 'lucide-react-native/icons/video';
import { colors } from '../../theme/colors';

const SECTIONS = [
  {
    title: 'STORE & CATALOG',
    items: [
      {
        label: 'Customers',
        subtitle: 'Manage shoppers, contact info & order history',
        destination: 'Customers',
        icon: 'customer',
        wide: true,
        accent: 'plum',
      },
      {
        label: 'Categories',
        subtitle: 'Dress collections',
        destination: 'Categories',
        icon: 'categories',
        accent: 'gold',
      },
      {
        label: 'Stock',
        subtitle: 'Inventory & alerts',
        destination: 'Stock',
        icon: 'stock',
        accent: 'amber',
      },
    ],
  },
  {
    title: 'MARKETING & OFFERS',
    items: [
      {
        label: 'Top Tag Offers',
        subtitle: 'Header promo tags',
        destination: 'TopTagOffers',
        icon: 'offers',
        accent: 'coral',
      },
      {
        label: 'Banner Management',
        subtitle: 'Hero & sale banners',
        destination: 'BannerManagement',
        icon: 'banners',
        accent: 'info',
      },
      {
        label: 'Coupons',
        subtitle: 'Discount codes',
        destination: 'Coupons',
        icon: 'coupons',
        accent: 'violet',
      },
      {
        label: 'Video Management',
        subtitle: 'Showcase reels',
        destination: 'VideoManagement',
        icon: 'videos',
        accent: 'rose',
      },
    ],
  },
  {
    title: 'INSIGHTS & SYSTEM',
    items: [
      {
        label: 'Reports',
        subtitle: 'Sales & analytics',
        destination: 'Reports',
        icon: 'reports',
        accent: 'success',
      },
      {
        label: 'Reviews',
        subtitle: 'Ratings & replies',
        destination: 'Reviews',
        icon: 'reviews',
        accent: 'gold',
      },
      {
        label: 'Settings',
        subtitle: 'Configure store preferences & workspace options',
        destination: 'Settings',
        icon: 'settings',
        wide: true,
        accent: 'plumDark',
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

const ACCENTS = {
  plum: {
    color: colors.primary,
    boxClass: 'border-primary/15 bg-[#F6EBF0]',
    glowClass: 'bg-primary/10',
    arrowClass: 'border-primary/15 bg-[#FAF3F6]',
  },
  plumDark: {
    color: colors['primary-dark'],
    boxClass: 'border-primary/15 bg-[#F2EAEE]',
    glowClass: 'bg-primary-dark/10',
    arrowClass: 'border-primary/15 bg-[#F7F1F4]',
  },
  gold: {
    color: colors['secondary-dark'],
    boxClass: 'border-secondary/35 bg-[#FBF4E4]',
    glowClass: 'bg-secondary/15',
    arrowClass: 'border-secondary/25 bg-[#FDF9F0]',
  },
  amber: {
    color: colors.warning,
    boxClass: 'border-warning/25 bg-[#FDF4E6]',
    glowClass: 'bg-warning/10',
    arrowClass: 'border-warning/20 bg-[#FEF8EE]',
  },
  coral: {
    color: colors.accent,
    boxClass: 'border-accent/25 bg-[#FBEFEE]',
    glowClass: 'bg-accent/15',
    arrowClass: 'border-accent/20 bg-[#FDF5F4]',
  },
  info: {
    color: colors.info,
    boxClass: 'border-info/20 bg-[#ECF3F9]',
    glowClass: 'bg-info/10',
    arrowClass: 'border-info/20 bg-[#F3F8FC]',
  },
  violet: {
    color: '#7044A5',
    boxClass: 'border-[#7044A5]/20 bg-[#F3EEFA]',
    glowClass: 'bg-[#7044A5]/10',
    arrowClass: 'border-[#7044A5]/15 bg-[#F8F5FC]',
  },
  rose: {
    color: colors['primary-light'],
    boxClass: 'border-primary-light/25 bg-[#F8EDF2]',
    glowClass: 'bg-primary-light/10',
    arrowClass: 'border-primary-light/20 bg-[#FBF3F7]',
  },
  success: {
    color: colors.success,
    boxClass: 'border-success/20 bg-[#EAF4EE]',
    glowClass: 'bg-success/10',
    arrowClass: 'border-success/20 bg-[#F2F8F4]',
  },
};

function MoreCard({ item, onPress }) {
  const Icon = ICONS[item.icon];
  const theme = ACCENTS[item.accent] || ACCENTS.plum;

  if (item.wide) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={item.label}
        onPress={onPress}
        className="relative w-full flex-row items-center overflow-hidden rounded-[20px] border border-border bg-surface px-4 py-3.5 shadow-sm active:opacity-85 active:scale-[0.99]"
      >
        <View
          pointerEvents="none"
          className={`absolute -right-6 -top-6 h-20 w-20 rounded-full ${theme.glowClass}`}
        />
        <View
          className={`mr-3.5 h-12 w-12 items-center justify-center rounded-2xl border ${theme.boxClass}`}
        >
          <Icon color={theme.color} size={22} strokeWidth={2} />
        </View>
        <View className="z-10 min-w-0 flex-1 pr-2">
          <Text numberOfLines={1} className="text-[14.5px] font-extrabold text-primary-dark">
            {item.label}
          </Text>
          <Text numberOfLines={1} className="mt-0.5 text-[11.5px] font-medium text-muted">
            {item.subtitle}
          </Text>
        </View>
        <View
          className={`z-10 h-8 w-8 items-center justify-center rounded-full border ${theme.arrowClass}`}
        >
          <ArrowUpRightIcon color={theme.color} size={15} strokeWidth={2.2} />
        </View>
      </Pressable>
    );
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={item.label}
      onPress={onPress}
      className="relative w-[48.3%] justify-between overflow-hidden rounded-[20px] border border-border bg-surface p-3.5 shadow-sm active:opacity-85 active:scale-[0.98]"
    >
      <View
        pointerEvents="none"
        className={`absolute -right-5 -top-5 h-16 w-16 rounded-full ${theme.glowClass}`}
      />
      <View className="z-10 flex-row items-start justify-between">
        <View
          className={`h-11 w-11 items-center justify-center rounded-2xl border ${theme.boxClass}`}
        >
          <Icon color={theme.color} size={20} strokeWidth={2} />
        </View>
        <View
          className={`h-7 w-7 items-center justify-center rounded-full border ${theme.arrowClass}`}
        >
          <ArrowUpRightIcon color={theme.color} size={13} strokeWidth={2.2} />
        </View>
      </View>
      <View className="z-10 mt-3.5">
        <Text numberOfLines={1} className="text-[13px] font-extrabold leading-[17px] text-primary-dark">
          {item.label}
        </Text>
        <Text numberOfLines={1} className="mt-0.5 text-[10.5px] font-medium leading-[14px] text-muted">
          {item.subtitle}
        </Text>
      </View>
    </Pressable>
  );
}

export default function More({ onNavigate }) {
  const totalTools = SECTIONS.reduce((count, section) => count + section.items.length, 0);

  return (
    <View className="w-full gap-5 pb-2">
      <View className="flex-row items-center justify-between px-0.5">
        <View>
          <Text className="text-[18px] font-extrabold tracking-[-0.3px] text-primary-dark">
            Store Tools
          </Text>
          <Text className="mt-0.5 text-xs font-medium text-muted">
            Manage catalog, offers &amp; store settings
          </Text>
        </View>
        <View className="rounded-full border border-secondary/35 bg-[#FBF4E4] px-3 py-1">
          <Text className="text-[10px] font-extrabold tracking-[0.4px] text-secondary-dark">
            {totalTools} modules
          </Text>
        </View>
      </View>

      {SECTIONS.map((section) => (
        <View key={section.title} className="gap-2.5">
          <View className="flex-row items-center gap-2 px-0.5">
            <View className="h-1.5 w-1.5 rounded-full bg-secondary" />
            <Text className="text-[10.5px] font-extrabold tracking-[1.2px] text-secondary-dark">
              {section.title}
            </Text>
          </View>
          <View className="flex-row flex-wrap justify-between gap-y-3">
            {section.items.map((item) => (
              <MoreCard
                key={item.destination}
                item={item}
                onPress={() => onNavigate?.(item.destination)}
              />
            ))}
          </View>
        </View>
      ))}
    </View>
  );
}