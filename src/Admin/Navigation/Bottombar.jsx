import React, { useState } from 'react';
import {
  Modal,
  Pressable,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import ClipboardListIcon from 'lucide-react-native/icons/clipboard-list';
import ChartNoAxesColumnIcon from 'lucide-react-native/icons/chart-no-axes-column';
import EllipsisIcon from 'lucide-react-native/icons/ellipsis';
import HouseIcon from 'lucide-react-native/icons/house';
import PackageIcon from 'lucide-react-native/icons/package';
import ReceiptTextIcon from 'lucide-react-native/icons/receipt-text';
import SettingsIcon from 'lucide-react-native/icons/settings-2';
import TagsIcon from 'lucide-react-native/icons/tags';
import UserIcon from 'lucide-react-native/icons/user-round';
import { colors } from '../../theme/colors';

const TABS = [
  { id: 'Home', label: 'Home', destination: 'Dashboard', icon: 'home' },
  { id: 'Products', label: 'Products', destination: 'Products', icon: 'products' },
  { id: 'Order', label: 'Order', destination: 'Orders', icon: 'orders' },
  { id: 'More', label: 'More', destination: null, icon: 'more' },
];

const QUICK_ACTIONS = [
  { label: 'Add Product', destination: 'AddProduct', icon: 'products' },
  { label: 'Create Bill', destination: 'Billing', icon: 'billing' },
  { label: 'Add Order', destination: 'AddOrder', icon: 'orders' },
  { label: 'Add Customer', destination: 'AddCustomer', icon: 'customer' },
];

const MORE_LINKS = [
  { label: 'Customers', destination: 'Customers', icon: 'customer' },
  { label: 'Categories', destination: 'Categories', icon: 'categories' },
  { label: 'Reports', destination: 'Reports', icon: 'reports' },
  { label: 'Settings', destination: 'Settings', icon: 'settings' },
];

const ICONS = {
  home: HouseIcon,
  products: PackageIcon,
  categories: TagsIcon,
  billing: ReceiptTextIcon,
  reports: ChartNoAxesColumnIcon,
  orders: ClipboardListIcon,
  customer: UserIcon,
  settings: SettingsIcon,
  more: EllipsisIcon,
};

function NavigationIcon({ name, color, size = 22 }) {
  const Icon = ICONS[name] || EllipsisIcon;
  return <Icon color={color} size={size} strokeWidth={2} />;
}

function MenuSheet({ visible, title, subtitle, items, onClose, onSelect, insets }) {
  return (
    <Modal
      animationType="slide"
      transparent
      visible={visible}
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <View className="flex-1 justify-end">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close menu"
          className="absolute inset-0 bg-black/40"
          onPress={onClose}
        />
        <View
          className="rounded-t-[26px] bg-surface px-[22px] pt-2.5"
          style={{ paddingBottom: Math.max(insets.bottom, 20) }}
        >
          <View className="mb-5 h-1 w-[38px] self-center rounded-full bg-border" />
          <View className="mb-[18px] flex-row items-center justify-between">
            <View>
              <Text className="text-xl font-bold text-primary">{title}</Text>
              <Text className="mt-1 text-xs text-muted">{subtitle}</Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close menu"
              onPress={onClose}
              hitSlop={10}
              className="h-8 w-8 items-center justify-center rounded-full bg-background active:opacity-70"
            >
              <Text className="text-2xl leading-[27px] text-muted">×</Text>
            </Pressable>
          </View>
          <View className="gap-2">
            {items.map((item) => (
              <Pressable
                key={item.destination}
                accessibilityRole="button"
                onPress={() => onSelect(item)}
                className="min-h-14 flex-row items-center rounded-[14px] bg-background px-3 active:opacity-70"
              >
                <View className="mr-3 h-[38px] w-[38px] items-center justify-center rounded-xl bg-background">
                  <NavigationIcon name={item.icon} color={colors.secondary} size={22} />
                </View>
                <Text className="flex-1 text-sm font-semibold text-primary">
                  {item.label}
                </Text>
                <Text className="ml-2 text-[26px] leading-7 text-muted">›</Text>
              </Pressable>
            ))}
          </View>
        </View>
      </View>
    </Modal>
  );
}

export default function Bottombar({
  activeTab,
  onNavigate,
  onQuickAction,
}) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const [selectedTab, setSelectedTab] = useState(activeTab || 'Home');
  const [openMenu, setOpenMenu] = useState(null);
  const currentTab = activeTab || selectedTab;
  const barWidth = Math.min(width, 760);

  const navigate = (destination, tab) => {
    if (tab) setSelectedTab(tab);
    onNavigate?.(destination);
  };

  const selectQuickAction = (item) => {
    setOpenMenu(null);
    if (onQuickAction) {
      onQuickAction(item.destination);
      return;
    }

    const activeDestination = item.destination === 'AddProduct' ? 'Products' : item.destination;
    const activeKey = activeDestination === 'Orders' || activeDestination === 'AddOrder'
      ? 'Order'
      : activeDestination === 'Billing'
        ? 'More'
        : activeDestination;
    navigate(item.destination, activeKey);
  };

  const selectMoreLink = (item) => {
    setOpenMenu(null);
    navigate(item.destination, 'More');
  };

  return (
    <>
      <View
        pointerEvents="box-none"
        className="absolute bottom-0 left-0 right-0 z-10 items-center"
      >
        <View
          className="min-h-[76px] max-w-[760px] flex-row items-center justify-between rounded-t-[22px] border-t border-border bg-surface px-[7px] pt-2.5 shadow-lg"
          style={{
            width: barWidth,
            paddingBottom: Math.max(insets.bottom, 8),
          }}
        >
          {TABS.slice(0, 2).map((tab) => (
            <NavigationItem
              key={tab.id}
              tab={tab}
              active={currentTab === tab.id}
              onPress={() => navigate(tab.destination, tab.id)}
            />
          ))}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Open quick actions"
            accessibilityHint="Add a product, create a bill, add an order, or add a customer"
            onPress={() => setOpenMenu('quick')}
            className="h-[76px] min-w-0 flex-1 -mt-[25px] items-center justify-start active:opacity-80 active:scale-95"
          >
            <View className="h-[58px] w-[58px] items-center justify-center rounded-full border-4 border-surface bg-primary shadow-lg">
              <Text className="mt-[-2px] text-[34px] font-light leading-[38px] text-surface">
                +
              </Text>
            </View>
            <Text className="mt-px text-center text-[9px] font-bold text-primary">
              Quick Add
            </Text>
          </Pressable>
          {TABS.slice(2).map((tab) => (
            <NavigationItem
              key={tab.id}
              tab={tab}
              active={currentTab === tab.id}
              onPress={() => {
                if (tab.id === 'More') {
                  setSelectedTab('More');
                  setOpenMenu('more');
                  return;
                }
                navigate(tab.destination, tab.id);
              }}
            />
          ))}
        </View>
      </View>
      <MenuSheet
        visible={openMenu === 'quick'}
        title="Quick actions"
        subtitle="Get things done faster"
        items={QUICK_ACTIONS}
        onClose={() => setOpenMenu(null)}
        onSelect={selectQuickAction}
        insets={insets}
      />
      <MenuSheet
        visible={openMenu === 'more'}
        title="More"
        subtitle="Explore admin tools"
        items={MORE_LINKS}
        onClose={() => setOpenMenu(null)}
        onSelect={selectMoreLink}
        insets={insets}
      />
    </>
  );
}

function NavigationItem({ tab, active, onPress }) {
  const iconColor = active ? colors.primary : colors.muted;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={tab.label}
      accessibilityState={{ selected: active }}
      onPress={onPress}
      className="relative h-[58px] min-w-0 flex-1 items-center justify-center px-px active:opacity-70"
    >
      {active ? (
        <View className="absolute -top-2.5 h-[3px] w-[18px] rounded-full bg-accent" />
      ) : null}
      <View
        className={`mb-0.5 h-[30px] w-[34px] items-center justify-center rounded-xl ${
          active ? 'bg-background' : ''
        }`}
      >
        <NavigationIcon name={tab.icon} color={iconColor} />
      </View>
      <Text
        className={`text-center text-[10px] tracking-[0.1px] ${
          active ? 'font-bold text-primary' : 'font-medium text-muted'
        }`}
      >
        {tab.label}
      </Text>
    </Pressable>
  );
}
