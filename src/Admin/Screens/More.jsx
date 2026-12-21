import React from 'react';
import { Pressable, Text, View } from 'react-native';
import ChartNoAxesColumnIcon from 'lucide-react-native/icons/chart-no-axes-column';
import SettingsIcon from 'lucide-react-native/icons/settings-2';
import TagsIcon from 'lucide-react-native/icons/tags';
import UserIcon from 'lucide-react-native/icons/user-round';
import TagIcon from 'lucide-react-native/icons/tag';
import ImageIcon from 'lucide-react-native/icons/image';
import TicketIcon from 'lucide-react-native/icons/ticket';
import VideoIcon from 'lucide-react-native/icons/video';
import MessageSquareIcon from 'lucide-react-native/icons/message-square';
import { colors } from '../../theme/colors';

const MORE_ITEMS = [
  { label: 'Customers', destination: 'Customers', icon: 'customer' },
  { label: 'Categories', destination: 'Categories', icon: 'categories' },
  { label: 'Stock', destination: 'Stock', icon: 'stock' },
  { label: 'Top Tag Offers', destination: 'TopTagOffers', icon: 'offers' },
  { label: 'Banner Management', destination: 'BannerManagement', icon: 'banners' },
  { label: 'Coupons', destination: 'Coupons', icon: 'coupons' },
  { label: 'Video Management', destination: 'VideoManagement', icon: 'videos' },
  { label: 'Reports', destination: 'Reports', icon: 'reports' },
  { label: 'Reviews', destination: 'Reviews', icon: 'reviews' },
  { label: 'Settings', destination: 'Settings', icon: 'settings' },
];

const ICONS = {
  customer: UserIcon,
  categories: TagsIcon,
  stock: TagsIcon,
  offers: TagIcon,
  banners: ImageIcon,
  coupons: TicketIcon,
  videos: VideoIcon,
  reports: ChartNoAxesColumnIcon,
  reviews: MessageSquareIcon,
  settings: SettingsIcon,
};

export default function More({ onNavigate }) {
  return (
    <View className="mt-6 gap-3">
      {MORE_ITEMS.map((item) => {
        const Icon = ICONS[item.icon];

        return (
          <Pressable
            key={item.destination}
            accessibilityRole="button"
            accessibilityLabel={item.label}
            onPress={() => onNavigate?.(item.destination)}
            className="min-h-[68px] flex-row items-center rounded-2xl border border-border bg-surface px-4 active:opacity-70"
          >
            <View className="mr-3 h-11 w-11 items-center justify-center rounded-xl bg-background">
              <Icon color={colors.secondary} size={22} strokeWidth={2} />
            </View>
            <Text className="flex-1 text-sm font-bold text-primary">{item.label}</Text>
            <Text className="text-[26px] leading-7 text-muted">›</Text>
          </Pressable>
        );
      })}
    </View>
  );
}