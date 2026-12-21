import React, { useState } from 'react';
import {
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  View,
} from 'react-native';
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
        <Text className="text-2xl font-extrabold text-primary">More</Text>
        <Text className="mt-1 text-sm text-muted">Your account and app options.</Text>

        <Pressable
          accessibilityRole="button"
          onPress={() => onNavigate('Account')}
          className="mt-5 flex-row items-center rounded-2xl bg-primary p-4"
        >
          <View className="h-11 w-11 items-center justify-center rounded-full bg-secondary">
            <Text className="text-lg font-extrabold text-text">
              {displayName.trim().charAt(0).toUpperCase() || 'U'}
            </Text>
          </View>
          <View className="ml-3 flex-1">
            <Text className="text-sm font-bold text-surface">{displayName}</Text>
            <Text className="mt-1 text-xs text-surface/80">
              {user?.email || 'View account details'}
            </Text>
          </View>
          <Text className="text-xl font-bold text-surface">›</Text>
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
            onPress={() => onNavigate('Account')}
          />
          <MoreLink
            title="About Us"
            description="Learn about our story, values, and team."
            onPress={() => onNavigate('About')}
          />
          <MoreLink
            title="Contact Us"
            description="Get in touch with Fashion Hub & Dress Studio."
            onPress={() => onNavigate('Contact')}
          />
          <MoreLink
            title="Privacy Policy"
            description="Read how we handle your information."
            onPress={() => onNavigate('Privacy')}
          />
        </View>

        <Pressable
          accessibilityRole="button"
          onPress={() => setConfirmLogout(true)}
          className="mt-6 min-h-12 items-center justify-center rounded-xl border border-danger/30 bg-surface"
        >
          <Text className="text-sm font-bold text-danger">Sign out</Text>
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

function MoreLink({ title, description, onPress }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      className="min-h-16 flex-row items-center rounded-2xl border border-border bg-surface px-4 py-3"
    >
      <View className="flex-1">
        <Text className="text-sm font-bold text-text">{title}</Text>
        <Text className="mt-1 text-xs text-muted">{description}</Text>
      </View>
      <Text className="ml-3 text-xl font-bold text-primary">›</Text>
    </Pressable>
  );
}
