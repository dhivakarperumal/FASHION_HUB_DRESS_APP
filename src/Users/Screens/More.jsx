import React, { useState } from 'react';
import {
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  View,
} from 'react-native';
import ChevronRightIcon from 'lucide-react-native/icons/chevron-right';
import InfoIcon from 'lucide-react-native/icons/info';
import LogOutIcon from 'lucide-react-native/icons/log-out';
import MailIcon from 'lucide-react-native/icons/mail';
import ShieldCheckIcon from 'lucide-react-native/icons/shield-check';
import UserRoundIcon from 'lucide-react-native/icons/user-round';
import api from '../../api';

export default function More({ user, onNavigate, onLogout, onUserUpdate }) {
  const [confirmLogout, setConfirmLogout] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [refreshError, setRefreshError] = useState('');
  const displayName = user?.name || user?.fullName || user?.username || 'Fashion Hub customer';

  const refreshAccount = async () => {
    setRefreshing(true);
    setRefreshError('');
    try {
      const { data } = await api.get('/auth/me');
      if (!data?.user || typeof data.user !== 'object') {
        throw new TypeError('The profile response was invalid.');
      }
      await onUserUpdate?.(data.user);
    } catch (error) {
      setRefreshError(error?.message || 'Unable to refresh your account details.');
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <>
      <ScrollView
        className="flex-1"
        contentContainerClassName="pb-28 pt-5"
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={refreshAccount} />
        }
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Open account profile"
          onPress={() => onNavigate('Account')}
          className="flex-row items-center rounded-3xl border border-secondary/50 bg-primary-dark p-5 shadow-md"
        >
          <View className="h-14 w-14 items-center justify-center rounded-2xl border border-secondary/50 bg-secondary/15">
            <Text className="text-xl font-extrabold text-secondary">
              {displayName.trim().charAt(0).toUpperCase() || 'U'}
            </Text>
          </View>
          <View className="ml-4 min-w-0 flex-1">
            <Text className="text-[10px] font-extrabold uppercase tracking-[1.5px] text-secondary">
              Your account
            </Text>
            <Text numberOfLines={1} className="mt-1 text-base font-extrabold text-surface">
              {displayName}
            </Text>
            <View className="mt-1 flex-row items-center">
              <MailIcon color="#E3CB93" size={13} strokeWidth={2} />
              <Text numberOfLines={1} className="ml-1.5 flex-1 text-xs text-surface/80">
                {user?.email || 'View account details'}
              </Text>
            </View>
          </View>
          <View className="ml-2 h-9 w-9 items-center justify-center rounded-full border border-secondary/40 bg-surface/10">
            <ChevronRightIcon color="#E3CB93" size={19} strokeWidth={2} />
          </View>
        </Pressable>

        {refreshError ? (
          <Text accessibilityRole="alert" className="mt-3 text-sm text-danger">
            {refreshError}
          </Text>
        ) : null}

        <View className="mt-5 gap-3">
          <MoreLink
            title="My Account"
            description="Profile information and account details."
            Icon={UserRoundIcon}
            iconColor="#7A284E"
            iconBackground="bg-primary/10"
            onPress={() => onNavigate('Account')}
          />
          <MoreLink
            title="About Us"
            description="Learn about our story, values, and team."
            Icon={InfoIcon}
            iconColor="#7A284E"
            iconBackground="bg-primary/10"
            onPress={() => onNavigate('About')}
          />
          <MoreLink
            title="Contact Us"
            description="Get in touch with Fashion Hub & Dress Studio."
            Icon={MailIcon}
            iconColor="#7A284E"
            iconBackground="bg-primary/10"
            onPress={() => onNavigate('Contact')}
          />
          <MoreLink
            title="Privacy Policy"
            description="Read how we handle your information."
            Icon={ShieldCheckIcon}
            iconColor="#7A284E"
            iconBackground="bg-primary/10"
            onPress={() => onNavigate('Privacy')}
          />
        </View>

        <Pressable
          accessibilityRole="button"
          onPress={() => setConfirmLogout(true)}
          className="mt-6 min-h-12 flex-row items-center justify-center rounded-2xl border border-primary/20 bg-primary/5"
        >
          <LogOutIcon color="#7A284E" size={17} strokeWidth={2} />
          <Text className="ml-2 text-sm font-bold text-primary">Sign out</Text>
        </Pressable>
      </ScrollView>

      <Modal
        visible={confirmLogout}
        transparent
        animationType="fade"
        onRequestClose={() => setConfirmLogout(false)}
      >
        <View className="flex-1 items-center justify-center bg-black/50 px-5">
          <View className="w-full rounded-2xl bg-surface p-5">
            <Text className="text-lg font-extrabold text-primary">Sign out?</Text>
            <Text className="mt-2 text-sm leading-5 text-muted">
              You will need to sign in again to access your account.
            </Text>
            <View className="mt-5 flex-row justify-end gap-3">
              <Pressable
                accessibilityRole="button"
                onPress={() => setConfirmLogout(false)}
                className="min-h-10 items-center justify-center rounded-xl border border-border px-4"
              >
                <Text className="text-xs font-bold text-text">Stay signed in</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                onPress={onLogout}
                className="min-h-10 items-center justify-center rounded-xl bg-primary px-4"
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

function MoreLink({
  title,
  description,
  Icon,
  iconColor,
  iconBackground,
  onPress,
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      className="min-h-[76px] flex-row items-center rounded-2xl border border-border bg-surface px-4 py-3 shadow-sm active:bg-background"
    >
      <View className={`h-11 w-11 items-center justify-center rounded-xl ${iconBackground}`}>
        <Icon color={iconColor} size={20} strokeWidth={2} />
      </View>
      <View className="flex-1">
        <Text className="ml-3 text-sm font-extrabold text-text">{title}</Text>
        <Text className="ml-3 mt-1 text-xs leading-4 text-muted">{description}</Text>
      </View>
      <ChevronRightIcon color="#806F76" size={19} strokeWidth={2} />
    </Pressable>
  );
}
