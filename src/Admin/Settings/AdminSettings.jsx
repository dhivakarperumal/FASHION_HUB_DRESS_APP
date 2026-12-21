import React from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import ChevronRightIcon from 'lucide-react-native/icons/chevron-right';
import HashIcon from 'lucide-react-native/icons/hash';
import HouseIcon from 'lucide-react-native/icons/house';
import PercentIcon from 'lucide-react-native/icons/percent';
import ReceiptTextIcon from 'lucide-react-native/icons/receipt-text';
import SettingsIcon from 'lucide-react-native/icons/settings-2';
import TruckIcon from 'lucide-react-native/icons/truck';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import ImagePageHeader from '../Commencomponents/ImagePageHeader';
import { colors } from '../../theme/colors';

const SETTINGS_ITEMS = [
  {
    title: 'Home Page Sections',
    description: 'Choose which sections appear on the homepage and set their order.',
    route: 'HomeSectionSettings',
    label: 'Configure home sections',
    Icon: HouseIcon,
  },
  {
    title: 'Tax Settings',
    description: 'Set GST status, percentage, and inclusive or exclusive calculation.',
    route: 'TaxSettings',
    label: 'Configure tax',
    Icon: PercentIcon,
  },
  {
    title: 'Receipt Settings',
    description: 'Manage the logo, studio details, and footer printed on receipts.',
    route: 'ReceiptSettings',
    label: 'Configure receipt',
    Icon: ReceiptTextIcon,
  },
  {
    title: 'Delivery Charges',
    description: 'Set delivery pricing, service area, and estimated arrival time.',
    route: 'DeliverySettings',
    label: 'Configure delivery',
    Icon: TruckIcon,
  },
  {
    title: 'Code Generation',
    description: 'Set prefixes, separators, and sequence length for new record codes.',
    route: 'CodeSettings',
    label: 'Configure code generation',
    Icon: HashIcon,
  },
];

export default function AdminSettings({ onNavigate, onBack }) {
  const insets = useSafeAreaInsets();

  return (
    <View className="flex-1 bg-background">
      <ImagePageHeader
        title="All Settings"
        subtitle="Store preferences and checkout configuration"
        backLabel="Back to More"
        onBack={onBack}
      />
      <ScrollView
        className="flex-1"
        contentContainerClassName="gap-3 px-4"
        contentContainerStyle={{ paddingBottom: Math.max(insets.bottom + 112, 128) }}
        showsVerticalScrollIndicator={false}
      >
        <View className="mb-1 rounded-2xl border border-primary/10 bg-surface p-4">
          <View className="flex-row items-center">
            <View className="h-10 w-10 items-center justify-center rounded-xl bg-primary/10">
              <SettingsIcon color={colors.primary} size={20} />
            </View>
            <View className="ml-3 flex-1">
              <Text className="text-sm font-extrabold text-text">Studio preferences</Text>
              <Text className="mt-1 text-xs leading-5 text-muted">
                Choose a setting to manage your storefront and checkout.
              </Text>
            </View>
          </View>
        </View>
        {SETTINGS_ITEMS.map(({ title, description, route, label, Icon }) => (
          <Pressable
            key={route}
            accessibilityRole="button"
            accessibilityLabel={title}
            accessibilityHint={description}
            onPress={() => onNavigate(route)}
            className="min-h-[88px] flex-row items-center rounded-2xl border border-border bg-surface p-4 active:bg-background"
          >
            <View className="h-11 w-11 items-center justify-center rounded-xl bg-primary-dark">
              <Icon color={colors['secondary-light']} size={20} strokeWidth={2} />
            </View>
            <View className="ml-3 min-w-0 flex-1">
              <Text className="text-sm font-extrabold text-text">{title}</Text>
              <Text className="mt-1 text-xs leading-4 text-muted">{description}</Text>
              <Text className="mt-2 text-[11px] font-bold text-primary">{label}</Text>
            </View>
            <ChevronRightIcon color={colors.primary} size={18} />
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}
