import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import api from '../../api';
import { colors } from '../../theme/colors';

export default function Account({ user, onNavigate }) {
  const [profile, setProfile] = useState(user || {});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    let active = true;

    api.get('/auth/me')
      .then(({ data }) => {
        if (active && data?.user && typeof data.user === 'object') {
          setProfile((current) => ({ ...current, ...data.user }));
        }
      })
      .catch((requestError) => {
        if (active) setError(requestError?.message || 'Could not refresh account details.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [retryKey]);

  const displayName =
    profile.name || profile.fullName || profile.username || 'Fashion Hub customer';

  return (
    <ScrollView
      className="flex-1"
      contentContainerClassName="px-4 pb-28 pt-5"
      showsVerticalScrollIndicator={false}
    >
      <Text className="text-2xl font-extrabold text-primary">My Account</Text>
      <Text className="mt-1 text-sm text-muted">Your profile and order shortcuts.</Text>

      <View className="mt-5 rounded-2xl bg-primary p-5">
        <View className="h-12 w-12 items-center justify-center rounded-full bg-secondary">
          <Text className="text-xl font-extrabold text-text">
            {displayName.trim().charAt(0).toUpperCase() || 'U'}
          </Text>
        </View>
        <Text className="mt-3 text-lg font-extrabold text-surface">{displayName}</Text>
        <Text className="mt-1 text-sm text-surface/80">
          {profile.email || 'Email not provided'}
        </Text>
        {profile.phone ? (
          <Text className="mt-1 text-sm text-surface/80">{profile.phone}</Text>
        ) : null}
      </View>

      {loading ? (
        <View className="mt-5 min-h-16 flex-row items-center justify-center rounded-xl bg-surface">
          <ActivityIndicator color={colors.primary} />
          <Text className="ml-3 text-xs text-muted">Refreshing your account...</Text>
        </View>
      ) : error ? (
        <View className="mt-4 rounded-xl border border-danger/20 bg-surface p-4">
          <Text accessibilityRole="alert" className="text-sm text-danger">{error}</Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              setLoading(true);
              setError('');
              setRetryKey((current) => current + 1);
            }}
            className="mt-3 self-start"
          >
            <Text className="text-sm font-bold text-primary">Try again</Text>
          </Pressable>
        </View>
      ) : null}

      <View className="mt-5 gap-3">
        <AccountLink
          title="My Orders"
          description="Review your recent purchases and order status."
          onPress={() => onNavigate('Orders')}
        />
        <AccountLink
          title="My Wishlist"
          description="See the styles you have saved."
          onPress={() => onNavigate('Wishlist')}
        />
        <AccountLink
          title="More options"
          description="Account and app options."
          onPress={() => onNavigate('More')}
        />
      </View>
    </ScrollView>
  );
}

function AccountLink({ title, description, onPress }) {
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
