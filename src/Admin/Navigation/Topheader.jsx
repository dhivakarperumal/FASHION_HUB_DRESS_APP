import React, { useState } from 'react';
import {
  ActivityIndicator,
  Image,
  ImageBackground,
  Modal,
  Pressable,
  ScrollView,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Rect } from 'react-native-svg';
import BellIcon from 'lucide-react-native/icons/bell';
import LogOutIcon from 'lucide-react-native/icons/log-out';
import TrendingDownIcon from 'lucide-react-native/icons/trending-down';
import UserIcon from 'lucide-react-native/icons/user-round';
import api from '../../api';
import { colors } from '../../theme/colors';

const COLORS = {
  primary: colors.primary,
  secondary: colors.secondary,
  background: colors.surface,
};

const ICONS = {
  menu: 'menu',
  bell: BellIcon,
  user: UserIcon,
  logout: LogOutIcon,
};

function MenuListIcon({ color, size = 22 }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Rect x="1.5" y="3" width="21" height="4" rx="2" fill={color} />
      <Rect x="1.5" y="10" width="16" height="4" rx="2" fill={color} />
      <Rect x="1.5" y="17" width="10" height="4" rx="2" fill={color} />
    </Svg>
  );
}

function getDisplayName(user, username) {
  if (username) return username;
  if (user?.name || user?.fullName || user?.displayName || user?.username) {
    return user.name || user.fullName || user.displayName || user.username;
  }
  return `${user?.firstName || ''} ${user?.lastName || ''}`.trim();
}

function HeaderIcon({ name, color, size = 22 }) {
  if (name === 'menu') {
    return <MenuListIcon color={color} size={size} />;
  }
  const Icon = ICONS[name] || UserIcon;
  return <Icon color={color} size={size} strokeWidth={2} />;
}

function MenuRow({ icon, label, onPress, destructive = false }) {
  const color = destructive ? colors.danger : colors.text;

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      className="min-h-[43px] flex-row items-center rounded-lg px-1 active:opacity-70"
    >
      <HeaderIcon name={icon} color={color} size={19} />
      <Text
        className={`ml-[11px] text-[13px] font-semibold ${destructive ? 'text-danger' : 'text-text'
          }`}
      >
        {label}
      </Text>
    </Pressable>
  );
}

export default function Topheader({
  user,
  username,
  notifications = [],
  notificationCount,
  sidebarOpen,
  onToggleSidebar,
  onNavigate,
  onLogout,
  onNotificationPress,
}) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const [openMenu, setOpenMenu] = useState(null);
  const [confirmLogout, setConfirmLogout] = useState(false);
  const [logoutError, setLogoutError] = useState('');
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [lowStockLoading, setLowStockLoading] = useState(false);
  const [lowStockError, setLowStockError] = useState('');
  const [lowStockProducts, setLowStockProducts] = useState([]);
  const displayName = getDisplayName(user, username);
  const initial = displayName.trim().charAt(0).toUpperCase() || '?';
  const notificationList = Array.isArray(notifications) ? notifications : [];
  const count = Number.isFinite(notificationCount)
    ? Math.max(0, notificationCount)
    : notificationList.length;
  const compact = width < 380;
  const badgeLabel = count > 99 ? '99+' : String(count);

  const closeMenu = () => setOpenMenu(null);

  const showProfile = () => {
    closeMenu();
    onNavigate?.('Profile');
  };

  const requestLogout = () => {
    closeMenu();
    setLogoutError('');
    setConfirmLogout(true);
  };

  const confirmSignOut = async () => {
    if (!onLogout) {
      setLogoutError('Logout is not configured for this app.');
      return;
    }

    setIsLoggingOut(true);
    setLogoutError('');
    try {
      await onLogout();
      setConfirmLogout(false);
      onNavigate?.('Login');
    } catch (error) {
      setLogoutError(
        error instanceof Error ? error.message : 'Unable to log out. Please try again.',
      );
    } finally {
      setIsLoggingOut(false);
    }
  };

  const selectNotification = (notification) => {
    closeMenu();
    onNotificationPress?.(notification);
  };

  const getStockLevel = (product) => {
    const stock = Number(product?.total_stock ?? product?.stock ?? product?.total_quantity ?? 0);
    return Number.isFinite(stock) ? Math.max(0, stock) : 0;
  };

  const isLowStockProduct = (product) => {
    const stock = getStockLevel(product);
    return stock > 0 && stock < 10;
  };

  const showLowStockPopup = async () => {
    setOpenMenu(openMenu === 'lowStock' ? null : 'lowStock');
    setLowStockLoading(true);
    setLowStockError('');
    try {
      const { data } = await api.get('/products/mine', {
        params: { page: 1, limit: 100, status: 'Low Stock' },
      });
      const rows = Array.isArray(data) ? data : data?.products;
      setLowStockProducts(
        (Array.isArray(rows) ? rows : []).filter(isLowStockProduct),
      );
    } catch (error) {
      setLowStockProducts([]);
      setLowStockError(error?.message || 'Could not load low stock products.');
    } finally {
      setLowStockLoading(false);
    }
  };

  return (
    <>
      <View
        className="z-20 overflow-hidden border-b border-[#C9A45C]/70 bg-primary shadow-sm"
      >
        <ImageBackground
          source={require('../../Images/mobilebg.png')}
          resizeMode="cover"
          className="w-full"
          style={{ height: insets.top + 64 }}
        >
          <View className="absolute inset-0 bg-[#2A0B1B]/45" />
          <View className="relative" style={{ paddingTop: insets.top }}>
            <View className="min-h-16 flex-row items-center px-3">
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={sidebarOpen ? 'Close navigation menu' : 'Open navigation menu'}
                accessibilityState={{ expanded: Boolean(sidebarOpen) }}
                onPress={onToggleSidebar}
                className="h-10 w-10 items-center justify-center rounded-xl bg-black/10 active:opacity-70"
              >
                <HeaderIcon name="menu" color="#FFFFFF" size={22} />
              </Pressable>

              <View className="ml-[7px] h-11 w-11 items-center justify-center rounded-xl border border-[#F4DDA7]/90 bg-[#2A0B1B]/75 p-[3px] shadow-sm">
                <View className="h-full w-full overflow-hidden rounded-lg bg-white">
                  <Image
                    source={require('../../Images/logo.jpeg')}
                    className="h-full w-full"
                    resizeMode="cover"
                    accessible={false}
                  />
                </View>
              </View>
              <View className="ml-2 min-w-0 flex-1">
                <Text
                  numberOfLines={1}
                  className="text-[14px] font-extrabold tracking-[0.1px] text-white"
                >
                  FASHION HUB &amp; DRESS STUDIO
                </Text>

                <Text className="text-[12px] font-medium text-[#F4DDA7]">
                  Hi, Welcome {displayName || 'User'} 👋
                </Text>
              </View>

              <View className="ml-1.5 shrink-0 flex-row items-center">
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Show low stock products"
                  onPress={showLowStockPopup}
                  className="h-10 flex-row items-center justify-center rounded-xl px-1.5 active:opacity-70"
                >
                  <TrendingDownIcon color="#F4DDA7" size={20} />
                  {!compact ? (
                    <Text className="ml-1 text-[11px] font-bold text-[#F4DDA7]">
                      Low Stock
                    </Text>
                  ) : null}
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={count ? `Notifications, ${count} unread` : 'Notifications'}
                  accessibilityState={{ expanded: openMenu === 'notifications' }}
                  onPress={() => setOpenMenu(openMenu === 'notifications' ? null : 'notifications')}
                  className="relative h-10 w-10 items-center justify-center rounded-xl active:opacity-70"
                >
                  <HeaderIcon name="bell" color="#FFFFFF" size={21} />
                  {count > 0 ? (
                    <View className="absolute right-0.5 top-0 min-h-4 min-w-4 items-center justify-center rounded-full border-[1.5px] border-white bg-accent px-[3px]">
                      <Text className="text-[8px] font-extrabold leading-[10px] text-primary">
                        {badgeLabel}
                      </Text>
                    </View>
                  ) : null}
                </Pressable>

                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={displayName ? `Profile menu for ${displayName}` : 'Profile menu'}
                  accessibilityState={{ expanded: openMenu === 'profile' }}
                  onPress={() => setOpenMenu('profile')}
                  className="ml-[9px] h-9 w-9 items-center justify-center rounded-full border-2 border-white/90 bg-primary shadow-md active:scale-95"
                >
                  <Text className="text-[15px] font-bold text-white">{initial}</Text>
                </Pressable>
              </View>
            </View>
          </View>
        </ImageBackground>
      </View>

      {/* Header menus */}
      <Modal
        visible={Boolean(openMenu)}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={closeMenu}
      >
        <View className="flex-1">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close menu"
            onPress={closeMenu}
            className="absolute inset-0 bg-black/30"
          />
          <View
            className={`self-end rounded-2xl border border-border bg-surface p-3.5 shadow-xl ${openMenu === 'notifications' || openMenu === 'lowStock'
                ? 'max-h-[420px] w-[320px] max-w-[92%]'
                : 'w-[248px]'
              } mx-3`}
            style={{ marginTop: insets.top + 60 }}
          >
            {openMenu === 'profile' ? (
              <>
                <View className="flex-row items-center pb-3">
                  <View className="h-[38px] w-[38px] items-center justify-center rounded-full bg-primary">
                    <Text className="text-[15px] font-bold text-surface">{initial}</Text>
                  </View>
                  <View className="ml-2.5 min-w-0 flex-1">
                    <Text numberOfLines={1} className="text-[13px] font-bold text-text">
                      {displayName || 'Account'}
                    </Text>
                    <Text className="mt-[3px] text-[11px] text-muted">Administrator</Text>
                  </View>
                </View>
                <View className="mb-[5px] h-px bg-border" />
                <MenuRow icon="user" label="Profile" onPress={showProfile} />
                <MenuRow
                  icon="logout"
                  label="Logout"
                  destructive
                  onPress={requestLogout}
                />
              </>
            ) : openMenu === 'lowStock' ? (
              <>
                <View className="flex-row items-center justify-between border-b border-border pb-2.5">
                  <View>
                    <Text className="text-[15px] font-bold text-primary">Low Stock Products</Text>
                    <Text className="mt-0.5 text-[10px] text-muted">
                      {lowStockLoading ? 'Loading...' : `${lowStockProducts.length} products`}
                    </Text>
                  </View>
                </View>
                {lowStockLoading ? (
                  <View className="items-center py-7">
                    <ActivityIndicator color={COLORS.primary} />
                  </View>
                ) : lowStockError ? (
                  <Text className="py-6 text-center text-xs text-danger">{lowStockError}</Text>
                ) : lowStockProducts.length ? (
                  <ScrollView className="shrink" showsVerticalScrollIndicator={false}>
                    {lowStockProducts.map((product, index) => (
                      <Pressable
                        key={product?.id || product?._id || `${product?.name || 'product'}-${index}`}
                        onPress={() => {
                          closeMenu();
                          onNavigate?.('Stock');
                        }}
                        className="flex-row items-center border-b border-border py-3 active:opacity-70"
                      >
                        <View className="mr-2.5 h-9 w-9 items-center justify-center rounded-xl bg-[#FFF7E6]">
                          <TrendingDownIcon color="#B45309" size={18} />
                        </View>
                        <View className="min-w-0 flex-1">
                          <Text numberOfLines={1} className="text-xs font-semibold text-text">
                            {product?.name || product?.title || 'Unnamed product'}
                          </Text>
                          <Text numberOfLines={1} className="mt-0.5 text-[10px] text-muted">
                            {product?.sku || product?.category || 'Low stock item'}
                          </Text>
                        </View>
                        <Text className="ml-2 text-base font-black text-[#B45309]">
                          {getStockLevel(product)}
                        </Text>
                      </Pressable>
                    ))}
                  </ScrollView>
                ) : (
                  <View className="items-center py-[26px]">
                    <Text className="text-[13px] font-semibold text-text">No low stock products</Text>
                  </View>
                )}
              </>
            ) : (
              <>
                <View className="flex-row items-center justify-between border-b border-border pb-2.5">
                  <Text className="text-[15px] font-bold text-primary">Notifications</Text>
                  {count > 0 ? (
                    <Text className="text-[11px] font-semibold text-secondary">{count} new</Text>
                  ) : null}
                </View>
                {notificationList.length ? (
                  <ScrollView
                    className="shrink"
                    showsVerticalScrollIndicator={false}
                  >
                    {notificationList.slice(0, 8).map((notification, index) => (
                      <Pressable
                        key={notification?.id || `${notification?.title || 'notification'}-${index}`}
                        accessibilityRole="button"
                        onPress={() => selectNotification(notification)}
                        className="flex-row items-start border-b border-border py-3 active:opacity-70"
                      >
                        <View className="mr-2.5 mt-[5px] h-2 w-2 rounded-full bg-accent" />
                        <View className="min-w-0 flex-1">
                          <Text numberOfLines={1} className="text-xs font-semibold text-text">
                            {notification?.title || notification?.message || 'Notification'}
                          </Text>
                          {notification?.detail ? (
                            <Text numberOfLines={2} className="mt-[3px] text-[11px] leading-4 text-muted">
                              {notification.detail}
                            </Text>
                          ) : null}
                          {notification?.time ? (
                            <Text className="mt-[5px] text-[10px] text-muted">
                              {notification.time}
                            </Text>
                          ) : null}
                        </View>
                      </Pressable>
                    ))}
                  </ScrollView>
                ) : (
                  <View className="items-center py-[26px]">
                    <Text className="text-[13px] font-semibold text-text">
                      You're all caught up
                    </Text>
                    <Text className="mt-[5px] text-center text-[11px] text-muted">
                      New notifications will appear here.
                    </Text>
                  </View>
                )}
              </>
            )}
          </View>
        </View>
      </Modal>

      <Modal
        visible={confirmLogout}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => {
          if (!isLoggingOut) setConfirmLogout(false);
        }}
      >
        <View className="flex-1 items-center justify-center px-6">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Cancel logout"
            disabled={isLoggingOut}
            onPress={() => setConfirmLogout(false)}
            className="absolute inset-0 bg-black/30"
          />
          <View className="w-full max-w-[360px] items-center rounded-2xl bg-surface p-[22px] shadow-xl">
            <View className="mb-3 h-12 w-12 items-center justify-center rounded-full bg-background">
              <HeaderIcon name="logout" color={COLORS.secondary} size={22} />
            </View>
            <Text className="text-[17px] font-bold text-primary">Confirm logout</Text>
            <Text className="mt-2 text-center text-[13px] text-muted">
              Are you sure you want to logout?
            </Text>
            {logoutError ? (
              <Text className="mt-3 text-center text-xs text-danger">{logoutError}</Text>
            ) : null}
            <View className="mt-[22px] w-full flex-row">
              <Pressable
                accessibilityRole="button"
                disabled={isLoggingOut}
                onPress={() => setConfirmLogout(false)}
                className={`mr-2 min-h-11 flex-1 items-center justify-center rounded-xl bg-background active:opacity-70 ${isLoggingOut ? 'opacity-50' : ''
                  }`}
              >
                <Text className="text-[13px] font-semibold text-text">Cancel</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                disabled={isLoggingOut}
                onPress={confirmSignOut}
                className={`ml-2 min-h-11 flex-1 items-center justify-center rounded-xl bg-primary active:opacity-70 ${isLoggingOut ? 'opacity-50' : ''
                  }`}
              >
                {isLoggingOut ? (
                  <ActivityIndicator color={COLORS.background} size="small" />
                ) : (
                  <Text className="text-[13px] font-bold text-surface">Logout</Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
}
