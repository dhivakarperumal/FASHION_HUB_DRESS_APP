import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  View,
} from 'react-native';
import KeyRoundIcon from 'lucide-react-native/icons/key-round';
import LogOutIcon from 'lucide-react-native/icons/log-out';
import MapPinIcon from 'lucide-react-native/icons/map-pin';
import PackageSearchIcon from 'lucide-react-native/icons/package-search';
import ShoppingBagIcon from 'lucide-react-native/icons/shopping-bag';
import UserRoundIcon from 'lucide-react-native/icons/user-round';
import ChevronRightIcon from 'lucide-react-native/icons/chevron-right';
import MailIcon from 'lucide-react-native/icons/mail';
import PencilIcon from 'lucide-react-native/icons/pencil';
import PhoneIcon from 'lucide-react-native/icons/phone';
import api from '../../api';
import { colors } from '../../theme/colors';
import PageContainer from '../Components/PageContainer';
import { SkeletonBlock } from '../Components/Skeleton';
import { getProductImageUri } from '../utils/catalog';
import {
  getCachedData,
  hasCachedData,
  ordersMyCacheKey,
  profileMeCacheKey,
  setCachedData,
} from '../utils/screenCache';
import ProfileChangePassword from './Profile/ProfileChangePassword';
import ProfileAddresses from './Profile/ProfileAddresses';
import ProfileInformation from './Profile/ProfileInformation';
import ProfileOrders from './Profile/ProfileOrders';
import useKeyboardBottomPadding from '../../Auth/useKeyboardBottomPadding';
import ProfileTrackOrder from './Profile/ProfileTrackOrder';

const SECTIONS = [
  {
    id: 'profile',
    label: 'My Profile',
    title: 'Profile information',
    description: 'Manage your personal details and contact information.',
    Icon: UserRoundIcon,
  },
  {
    id: 'orders',
    label: 'My Orders',
    title: 'My orders',
    description: 'Review purchases and follow order progress.',
    Icon: ShoppingBagIcon,
  },
  {
    id: 'track',
    label: 'Track Order',
    title: 'Track order',
    description: 'Find an order by its ID or order number.',
    Icon: PackageSearchIcon,
  },
  {
    id: 'address',
    label: 'My Addresses',
    title: 'My addresses',
    description: 'Manage your saved delivery addresses.',
    Icon: MapPinIcon,
  },
  {
    id: 'password',
    label: 'Change Password',
    title: 'Change password',
    description: 'Update your password and keep your account secure.',
    Icon: KeyRoundIcon,
  },
];

const QUICK_LINKS = [
  { id: 'profile', label: 'My Profile', Icon: UserRoundIcon },
  { id: 'orders', label: 'My Orders', Icon: ShoppingBagIcon },
  { id: 'address', label: 'My Address', Icon: MapPinIcon },
  { id: 'password', label: 'Change Password', Icon: KeyRoundIcon },
];

export default function Account({
  user,
  initialSection = 'profile',
  onNavigate,
  onLogout,
  onUserUpdate,
  onSectionChange,
}) {
  const keyboardBottomPadding = useKeyboardBottomPadding();
  const userId = user?.user_id ?? user?.id;
  const profileKey = profileMeCacheKey(userId);
  const ordersKey = ordersMyCacheKey(userId);
  const [profile, setProfile] = useState(() => ({
    ...(user || {}),
    ...(getCachedData(profileKey) || {}),
  }));
  const [profileLoading, setProfileLoading] = useState(
    () => !hasCachedData(profileKey),
  );
  const [profileError, setProfileError] = useState('');
  const [profileRetryKey, setProfileRetryKey] = useState(0);
  const [activeSection, setActiveSection] = useState(initialSection);
  const [orders, setOrders] = useState(() => getCachedData(ordersKey) || []);
  const [ordersLoading, setOrdersLoading] = useState(
    () => !hasCachedData(ordersKey),
  );
  const [ordersError, setOrdersError] = useState('');
  const [ordersRetryKey, setOrdersRetryKey] = useState(0);
  const [selectedOrderId, setSelectedOrderId] = useState('');
  const [logoutVisible, setLogoutVisible] = useState(false);
  const [refreshToken, setRefreshToken] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const refreshRequests = useRef({ token: 0, pending: new Set() });

  const finishRefresh = useCallback((token, section) => {
    const request = refreshRequests.current;
    if (request.token !== token || !request.pending.has(section)) return;
    request.pending.delete(section);
    if (request.pending.size === 0) setRefreshing(false);
  }, []);

  useEffect(() => {
    if (SECTIONS.some(section => section.id === initialSection)) {
      setActiveSection(initialSection);
      onSectionChange?.(initialSection);
    }
  }, [initialSection, onSectionChange]);

  const selectSection = section => {
    if (refreshing) {
      refreshRequests.current.pending.clear();
      setRefreshing(false);
    }
    setActiveSection(section);
    onSectionChange?.(section);
  };

  const refreshAccount = () => {
    const token = refreshRequests.current.token + 1;
    const pending = new Set(['profile']);
    if (['orders', 'track'].includes(activeSection)) pending.add('orders');
    if (activeSection === 'address') pending.add('addresses');
    refreshRequests.current = { token, pending };
    setRefreshing(true);
    setRefreshToken(token);
  };

  useEffect(() => {
    const isInitialLoad = !profileRetryKey && !refreshToken;
    if (isInitialLoad && hasCachedData(profileKey)) {
      setProfile(current => ({ ...current, ...getCachedData(profileKey) }));
      setProfileLoading(false);
      return undefined;
    }

    let active = true;
    setProfileLoading(true);
    setProfileError('');
    api
      .get('/auth/me')
      .then(({ data }) => {
        if (!data?.user || typeof data.user !== 'object') {
          throw new TypeError('The profile response was invalid.');
        }
        setCachedData(profileKey, data.user);
        if (active) setProfile(current => ({ ...current, ...data.user }));
      })
      .catch(error => {
        if (!active) return;
        console.error('[Profile] Could not load account information:', error);
        setProfileError(error?.message || 'Unable to load your profile.');
      })
      .finally(() => {
        if (active) {
          setProfileLoading(false);
          if (refreshToken) finishRefresh(refreshToken, 'profile');
        }
      });

    return () => {
      active = false;
    };
  }, [finishRefresh, profileKey, profileRetryKey, refreshToken]);

  useEffect(() => {
    if (!['orders', 'track'].includes(activeSection)) return undefined;
    const isInitialLoad = !ordersRetryKey && !refreshToken;
    if (isInitialLoad && hasCachedData(ordersKey)) {
      const cachedOrders = getCachedData(ordersKey);
      setOrders(cachedOrders);
      if (activeSection === 'orders' && cachedOrders.length) {
        const firstOrder = cachedOrders[0];
        setSelectedOrderId(current =>
          current || String(firstOrder.id ?? firstOrder.order_no ?? 0),
        );
      }
      setOrdersLoading(false);
      return undefined;
    }

    let active = true;
    setOrdersLoading(true);
    setOrdersError('');
    api
      .get('/orders/my')
      .then(({ data }) => {
        if (!Array.isArray(data)) {
          throw new TypeError('The orders response was invalid.');
        }
        setCachedData(ordersKey, data);
        if (active) {
          setOrders(data);
          if (activeSection === 'orders' && data.length) {
            const firstOrder = data[0];
            setSelectedOrderId(current =>
              current || String(firstOrder.id ?? firstOrder.order_no ?? 0),
            );
          }
        }
      })
      .catch(error => {
        if (!active) return;
        console.error('[Profile] Could not load orders:', error);
        setOrdersError(error?.message || 'Could not load your orders.');
      })
      .finally(() => {
        if (active) {
          setOrdersLoading(false);
          if (refreshToken) finishRefresh(refreshToken, 'orders');
        }
      });

    return () => {
      active = false;
    };
  }, [activeSection, finishRefresh, ordersKey, ordersRetryKey, refreshToken]);

  const handleProfileChange = async updatedProfile => {
    const mergedProfile = { ...profile, ...updatedProfile };
    setCachedData(profileKey, mergedProfile);
    setProfile(mergedProfile);
    await onUserUpdate?.(updatedProfile);
  };

  const handleOrderFound = order => {
    setSelectedOrderId(String(order.id ?? order.order_no));
    selectSection('orders');
  };

  const activeSectionData =
    SECTIONS.find(section => section.id === activeSection) || SECTIONS[0];
  const ActiveIcon = activeSectionData.Icon;
  const displayName =
    profile.name || profile.fullName || profile.username || 'Fashion Hub customer';
  const initials = displayName
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map(part => part[0])
    .join('')
    .toUpperCase();
  const avatarUri = getProductImageUri({ image: profile.profile_image });

  return (
    <>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        className="flex-1"
      >
        <ScrollView
          className="flex-1"
          contentContainerStyle={{
            paddingBottom: Math.max(40, keyboardBottomPadding),
          }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={refreshAccount} />
          }
        >
          <PageContainer className="pt-4">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Edit your profile"
          onPress={() => selectSection('profile')}
          className="overflow-hidden rounded-[24px] border border-secondary bg-primary-dark shadow-md"
        >
          <View className="flex-row items-center p-4">
            <View className="relative h-[66px] w-[66px] items-center justify-center rounded-full border-[3px] border-surface bg-secondary-light">
              {avatarUri ? (
                <Image
                  source={{ uri: avatarUri }}
                  className="h-full w-full rounded-full"
                  resizeMode="cover"
                  accessibilityLabel={`${displayName}'s profile photo`}
                />
              ) : (
                <Text className="font-serif text-3xl font-extrabold text-primary-dark">
                  {initials || 'U'}
                </Text>
              )}
              <View className="absolute -bottom-1 -right-1 h-7 w-7 items-center justify-center rounded-full border-2 border-primary-dark bg-surface">
                <PencilIcon color={colors.primary} size={13} />
              </View>
            </View>
            <View className="ml-4 min-w-0 flex-1">
              <Text
                numberOfLines={1}
                className="font-serif text-xl font-extrabold text-surface"
              >
                {displayName}
              </Text>
              {profileLoading ? (
                <View className="mt-3 gap-2">
                  <SkeletonBlock className="h-3 w-36 bg-primary-light" />
                  <SkeletonBlock className="h-3 w-24 bg-primary-light" />
                </View>
              ) : (
                <View className="mt-1 flex-row items-center">
                  <MailIcon color="#FFFFFF" size={15} />
                  <Text numberOfLines={1} className="ml-2 flex-1 text-xs text-surface/90">
                    {profile.email || 'Email not provided'}
                  </Text>
                </View>
              )}
              {!profileLoading && profile.phone ? (
                <View className="mt-1 flex-row items-center">
                  <PhoneIcon color="#FFFFFF" size={14} />
                  <Text numberOfLines={1} className="ml-2 text-xs text-surface/90">
                    {profile.phone}
                  </Text>
                </View>
              ) : null}
            </View>
            <View className="mx-3 h-14 w-px bg-secondary" />
            <ChevronRightIcon color="#FFFFFF" size={25} />
          </View>
        </Pressable>

        {profileError ? (
          <View className="mt-3 rounded-xl border border-danger/20 bg-danger/5 p-3">
            <Text accessibilityRole="alert" className="text-xs text-danger">
              {profileError}
            </Text>
            <Pressable
              accessibilityRole="button"
              onPress={() => setProfileRetryKey(current => current + 1)}
              className="mt-2 self-start"
            >
              <Text className="text-xs font-bold text-primary">Try again</Text>
            </Pressable>
          </View>
        ) : null}

        <View className="mt-4 flex-row gap-2">
          {QUICK_LINKS.map(({ id, label, Icon }) => {
            const selected = id === activeSection;
            return (
              <Pressable
                key={id}
                accessibilityRole="tab"
                accessibilityState={{ selected }}
                onPress={() => selectSection(id)}
                className={`min-h-[82px] min-w-0 flex-1 items-center justify-center overflow-hidden rounded-2xl border px-1 py-3 ${
                  selected
                    ? 'border-secondary bg-[#FFF7E8] shadow-md'
                    : 'border-secondary-light bg-surface shadow-sm'
                }`}
              >
                {selected ? (
                  <View className="absolute top-0 h-1 w-8 rounded-full bg-secondary" />
                ) : null}
                <Icon
                  color={selected ? colors.primaryDark : colors.primary}
                  size={21}
                  strokeWidth={2.5}
                />
                <Text
                  numberOfLines={1}
                  className={`mt-2 text-center text-[9px] font-bold ${
                    selected ? 'text-primary-dark' : 'text-primary-dark'
                  }`}
                >
                  {label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <Pressable
          accessibilityRole="tab"
          accessibilityLabel="Track order"
          accessibilityState={{ selected: activeSection === 'track' }}
          onPress={() => selectSection('track')}
          className={`mt-3 flex-row items-center self-end rounded-full border px-3 py-1.5 ${
            activeSection === 'track'
              ? 'border-secondary bg-secondary-light/25 shadow-sm'
              : 'border-secondary-light bg-surface'
          }`}
        >
          <PackageSearchIcon
            color={activeSection === 'track' ? colors.primaryDark : colors.primary}
            size={13}
          />
          <Text className="ml-1.5 text-[10px] font-bold text-primary-dark">
            Track order
          </Text>
        </Pressable>

        <View className="mt-4 overflow-hidden rounded-[24px] border border-secondary bg-surface shadow-md">
          <View className="flex-row items-center bg-primary-dark px-4 py-4">
            <View className="h-12 w-12 items-center justify-center rounded-full bg-primary">
              <ActiveIcon color="#FFFFFF" size={22} />
            </View>
            <View className="ml-3 flex-1">
              <Text className="font-serif text-xl font-extrabold text-surface">
                {activeSectionData.title}
              </Text>
              <Text className="mt-0.5 text-xs leading-4 text-surface/80">
                {activeSectionData.description}
              </Text>
            </View>
          </View>

          {activeSection === 'profile' ? (
            <ProfileInformation
              profile={profile}
              onProfileChange={handleProfileChange}
            />
          ) : activeSection === 'orders' ? (
            <View className="p-4">
              <ProfileOrders
                orders={orders}
                loading={ordersLoading}
                error={ordersError}
                onRetry={() => setOrdersRetryKey(current => current + 1)}
                onNavigate={onNavigate}
                selectedOrderId={selectedOrderId}
                onSelectOrder={setSelectedOrderId}
              />
            </View>
          ) : activeSection === 'track' ? (
            <ProfileTrackOrder
              orders={orders}
              loading={ordersLoading}
              error={ordersError}
              onRetry={() => setOrdersRetryKey(current => current + 1)}
              onOrderFound={handleOrderFound}
            />
          ) : activeSection === 'address' ? (
            <ProfileAddresses
              profile={profile}
              refreshToken={refreshToken}
              onRefreshComplete={finishRefresh}
            />
          ) : (
            <ProfileChangePassword />
          )}
        </View>

        <Pressable
          accessibilityRole="button"
          onPress={() => setLogoutVisible(true)}
          className="mt-4 min-h-11 flex-row items-center justify-center rounded-xl border border-danger/25 bg-surface"
        >
          <LogOutIcon color={colors.danger} size={16} />
          <Text className="ml-2 text-xs font-bold text-danger">
            Sign out of your account
          </Text>
        </Pressable>
          </PageContainer>
        </ScrollView>
      </KeyboardAvoidingView>

      <Modal
        visible={logoutVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setLogoutVisible(false)}
      >
        <View className="flex-1 items-center justify-center bg-black/50 px-5">
          <View className="w-full rounded-2xl bg-surface p-5">
            <View className="h-11 w-11 items-center justify-center rounded-xl bg-danger/5">
              <LogOutIcon color={colors.danger} size={20} />
            </View>
            <Text className="mt-4 text-lg font-extrabold text-primary-dark">
              Sign out of your account?
            </Text>
            <Text className="mt-2 text-sm leading-5 text-muted">
              You will need to sign in again to view your account and orders.
            </Text>
            <View className="mt-5 flex-row justify-end gap-2">
              <Pressable
                accessibilityRole="button"
                onPress={() => setLogoutVisible(false)}
                className="min-h-10 items-center justify-center rounded-xl border border-border px-4"
              >
                <Text className="text-xs font-bold text-primary-dark">
                  Stay signed in
                </Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                onPress={onLogout}
                className="min-h-10 items-center justify-center rounded-xl bg-danger px-4"
              >
                <Text className="text-xs font-bold text-surface">Sign out</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
}
