import React, { useState } from 'react';
import {
  Image,
  ImageBackground,
  Modal,
  Pressable,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Polygon, Stop } from 'react-native-svg';
import ClipboardListIcon from 'lucide-react-native/icons/clipboard-list';
import ChartNoAxesColumnIcon from 'lucide-react-native/icons/chart-no-axes-column';
import EllipsisIcon from 'lucide-react-native/icons/ellipsis';
import Grid2X2PlusIcon from 'lucide-react-native/icons/grid-2x2-plus';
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
  { id: 'More', label: 'More', destination: 'More', icon: 'more' },
];

const QUICK_ACTIONS = [
  { label: 'View All Bills', destination: 'Billing', icon: 'billing' },
  { label: 'Create New Bill', destination: 'CreateBill', icon: 'billing' },
];

const ACTIVE_TAB_BY_ROUTE = {
  Dashboard: 'Home',
  Products: 'Products',
  AddProduct: 'Products',
  ProductDetails: 'Products',
  Categories: 'Products',
  Stock: 'Products',
  Orders: 'Order',
  AddOrder: 'Order',
  OrderDetails: 'Order',
  AddCustomer: 'More',
  Customers: 'More',
  Billing: 'More',
  CreateBill: 'More',
  TopTagOffers: 'More',
  BannerManagement: 'More',
  Coupons: 'More',
  VideoManagement: 'More',
  Reports: 'More',
  Reviews: 'More',
  Settings: 'More',
  Profile: 'More',
  More: 'More',
};

const ICONS = {
  home: HouseIcon,
  products: PackageIcon,
  categories: TagsIcon,
  billing: ReceiptTextIcon,
  reports: ChartNoAxesColumnIcon,
  orders: ClipboardListIcon,
  customer: UserIcon,
  settings: SettingsIcon,
  more: Grid2X2PlusIcon,
};

function NavigationIcon({ name, color, size = 22, strokeWidth = 2 }) {
  const Icon = ICONS[name] || EllipsisIcon;
  return <Icon color={color} size={size} strokeWidth={strokeWidth} />;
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
          <View className="flex-row gap-3">
            {items.map((item) => (
              <Pressable
                key={item.destination}
                accessibilityRole="button"
                onPress={() => onSelect(item)}
                className="min-h-24 flex-1 items-center justify-center overflow-hidden rounded-[14px] border border-secondary/30 px-2 py-3 active:opacity-70"
              >
                <ImageBackground
                  source={require('../../Images/mobilebg.png')}
                  resizeMode="cover"
                  className="absolute inset-0"
                  accessible={false}
                >
                  <View className="absolute inset-0 bg-primary-dark/70" />
                </ImageBackground>
                <View className="z-10 mb-2 h-10 w-10 items-center justify-center rounded-xl border border-white/20 bg-white/15">
                  <NavigationIcon name={item.icon} color={colors.surface} size={22} />
                </View>
                <Text className="z-10 text-center text-xs font-semibold text-surface">
                  {item.label}
                </Text>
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
  activeRoute,
  onNavigate,
  onQuickAction,
}) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const [selectedTab, setSelectedTab] = useState(activeTab || 'Home');
  const [openMenu, setOpenMenu] = useState(null);
  const currentTab = activeRoute
    ? ACTIVE_TAB_BY_ROUTE[activeRoute] || activeTab || 'More'
    : activeTab || selectedTab;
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
        || activeDestination === 'CreateBill'
        ? 'More'
        : activeDestination;
    navigate(item.destination, activeKey);
  };

  return (
    <>
      <View
        pointerEvents="box-none"
        className="absolute bottom-0 left-0 right-0 z-10 items-center"
      >
        <View
          className="relative max-w-[760px]"
          style={{ width: barWidth }}
        >
          <View
            pointerEvents="none"
            className="absolute inset-0 overflow-hidden border-t border-[#C9A45C]/70"
          >
            <Image
              source={require('../../Images/mobilebg.png')}
              resizeMode="cover"
              className="h-full w-full"
              accessible={false}
            />
            <View className="absolute inset-0 bg-[#2A0B1B]/55" />
          </View>
          <View
            className="relative min-h-[76px] flex-row items-center justify-between px-[7px] pt-2.5"
            style={{ paddingBottom: Math.max(insets.bottom, 8) }}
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
              accessibilityHint="View all bills or create a new bill"
              onPress={() => setOpenMenu('quick')}
              className="h-[76px] min-w-0 flex-1 -mt-[25px] items-center justify-start active:opacity-80 active:scale-95"
            >
              <View className="h-[58px] w-[58px] items-center justify-center rounded-full border-4 border-white/90 bg-primary shadow-lg">
                <Text className="mt-[-2px] text-[34px] font-light leading-[38px] text-white">
                  +
                </Text>
              </View>
              <Text className="mt-px text-center text-[9px] font-bold text-[#F4DDA7]">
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
                      navigate(tab.destination, tab.id);
                      return;
                  }
                  navigate(tab.destination, tab.id);
                }}
              />
            ))}
          </View>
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
    </>
  );
}

const ACTIVE_BAR_STYLE = {
  position: 'absolute',
  top: -10,
  width: '62%',
  height: 3,
  borderBottomLeftRadius: 3,
  borderBottomRightRadius: 3,
  backgroundColor: '#FFE8AD',
  shadowColor: '#F4DDA7',
  shadowOffset: { width: 0, height: 2 },
  shadowOpacity: 0.85,
  shadowRadius: 5,
  elevation: 3,
};

const ACTIVE_SPOTLIGHT_STYLE = {
  position: 'absolute',
  top: -10,
  left: 0,
  right: 0,
  height: 68,
};

const TAB_ITEM_STYLE = {
  position: 'relative',
  height: 58,
  minWidth: 0,
  flex: 1,
  alignItems: 'center',
  justifyContent: 'center',
  paddingHorizontal: 1,
};

const ICON_WRAP_STYLE = {
  width: 30,
  height: 30,
  marginBottom: 3,
  alignItems: 'center',
  justifyContent: 'center',
};

const ACTIVE_LABEL_STYLE = {
  textAlign: 'center',
  fontSize: 10,
  lineHeight: 13,
  fontWeight: '700',
  letterSpacing: 0.25,
  color: '#FFE8AD',
};

const INACTIVE_LABEL_STYLE = {
  textAlign: 'center',
  fontSize: 10,
  lineHeight: 13,
  fontWeight: '500',
  letterSpacing: 0.2,
  color: 'rgba(255, 255, 255, 0.72)',
};

function NavigationItem({ tab, active, onPress }) {
  const iconColor = active ? '#FFE8AD' : 'rgba(255, 255, 255, 0.72)';
  const gradientId = `goldSpotlight-${tab.id}`;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={tab.label}
      accessibilityState={{ selected: active }}
      onPress={onPress}
      className="active:opacity-75"
      style={TAB_ITEM_STYLE}
    >
      {active ? (
        <>
          <View pointerEvents="none" style={ACTIVE_SPOTLIGHT_STYLE}>
            <Svg
              width="100%"
              height="100%"
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
            >
              <Defs>
                <LinearGradient id={gradientId} x1="0%" y1="0%" x2="0%" y2="100%">
                  <Stop offset="0%" stopColor="#F4DDA7" stopOpacity="0.34" />
                  <Stop offset="45%" stopColor="#F4DDA7" stopOpacity="0.13" />
                  <Stop offset="100%" stopColor="#F4DDA7" stopOpacity="0" />
                </LinearGradient>
              </Defs>
              <Polygon
                points="19,0 81,0 98,100 2,100"
                fill={`url(#${gradientId})`}
              />
            </Svg>
          </View>
          <View pointerEvents="none" style={ACTIVE_BAR_STYLE} />
        </>
      ) : null}
      <View style={ICON_WRAP_STYLE}>
        <NavigationIcon
          name={tab.icon}
          color={iconColor}
          size={active ? 22 : 21}
          strokeWidth={active ? 2.3 : 1.75}
        />
      </View>
      <Text
        numberOfLines={1}
        style={active ? ACTIVE_LABEL_STYLE : INACTIVE_LABEL_STYLE}
      >
        {tab.label}
      </Text>
    </Pressable>
  );
}
