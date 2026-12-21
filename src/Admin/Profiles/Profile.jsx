import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import ArrowLeftIcon from 'lucide-react-native/icons/arrow-left';
import LogOutIcon from 'lucide-react-native/icons/log-out';
import MailIcon from 'lucide-react-native/icons/mail';
import MapPinIcon from 'lucide-react-native/icons/map-pin';
import PhoneIcon from 'lucide-react-native/icons/phone';
import RefreshIcon from 'lucide-react-native/icons/refresh-cw';
import SaveIcon from 'lucide-react-native/icons/save';
import ShieldCheckIcon from 'lucide-react-native/icons/shield-check';
import UserRoundIcon from 'lucide-react-native/icons/user-round';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import useAdminRefresh from '../hooks/useAdminRefresh';
import { SkeletonText } from '../../Components/Skeleton';
import api from '../../api';
import { colors } from '../../theme/colors';

const toText = (value, fallback = '') => (
  value == null || value === '' ? fallback : String(value)
);

function getProfile(user) {
  return {
    name: toText(user?.name || user?.fullName || user?.displayName),
    username: toText(user?.username),
    email: toText(user?.email),
    phone: toText(user?.phone || user?.mobile),
    address: toText(user?.address),
    role: toText(user?.role, 'Administrator'),
    status: toText(user?.status, 'Active'),
    userId: toText(user?.user_id || user?.userId || user?.id || user?._id),
  };
}

function ProfileField({
  label,
  value,
  onChangeText,
  placeholder,
  multiline = false,
  keyboardType,
  editable = true,
}) {
  return (
    <View className="mb-4">
      <Text className="mb-1.5 text-xs font-bold text-text">{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.muted}
        keyboardType={keyboardType}
        multiline={multiline}
        editable={editable}
        textAlignVertical={multiline ? 'top' : 'center'}
        className={`rounded-xl border border-border px-3.5 text-sm ${
          editable ? 'bg-background text-text' : 'bg-[#F3EFEC] text-muted'
        } ${
          multiline ? 'min-h-24 py-3' : 'h-12'
        }`}
      />
    </View>
  );
}

export default function Profile({ user, onNavigate, onBack, onLogout, onUserUpdate }) {
  const insets = useSafeAreaInsets();
  const [profile, setProfile] = useState(() => getProfile(user));
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);

  useEffect(() => {
    let active = true;
    setProfile(getProfile(user));
    setLoading(true);
    setError('');

    api.get('/auth/me')
      .then(({ data }) => {
        if (!active) return;
        const currentUser = data?.user || data;
        setProfile(getProfile({ ...user, ...currentUser }));
      })
      .catch((requestError) => {
        if (active) setError(requestError?.message || 'Could not refresh your profile information.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [user]);

  const refreshProfile = useCallback(async () => {
    setProfile(getProfile(user));
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get('/auth/me');
      const currentUser = data?.user || data;
      const updatedUser = { ...user, ...currentUser };
      setProfile(getProfile(updatedUser));
      onUserUpdate?.(updatedUser);
    } catch (requestError) {
      setError(requestError?.message || 'Could not refresh your profile information.');
    } finally {
      setLoading(false);
    }
  }, [onUserUpdate, user]);

  const refreshControl = useAdminRefresh(refreshProfile);

  const updateField = (field, value) => {
    setNotice('');
    setProfile((current) => ({ ...current, [field]: value }));
  };

  const saveProfile = async () => {
    if (!profile.name.trim() || !profile.email.trim()) {
      setError('Name and email are required.');
      return;
    }

    setSaving(true);
    setError('');
    setNotice('');
    try {
      const { data } = await api.put('/auth/me', {
        name: profile.name.trim(),
        email: profile.email.trim(),
        phone: profile.phone.trim(),
        address: profile.address.trim(),
      });
      const updatedUser = { ...user, ...(data?.user || {}) };
      setProfile(getProfile(updatedUser));
      onUserUpdate?.(updatedUser);
      setNotice('Profile saved successfully.');
    } catch (requestError) {
      setError(requestError?.message || 'Could not save your profile.');
    } finally {
      setSaving(false);
    }
  };

  const confirmLogout = () => {
    setLogoutConfirmOpen(true);
  };

  const initial = profile.name.trim().charAt(0).toUpperCase()
    || profile.username.trim().charAt(0).toUpperCase()
    || 'U';

  return (
    <View className="flex-1">
      <View
        className="mb-5 w-full border-b border-border bg-surface shadow-sm"
        style={{ paddingTop: insets.top }}
      >
        <View className="min-h-[56px] w-full max-w-[1080px] flex-row items-center justify-between gap-3 self-center px-4 py-2">
          <View className="min-w-0 flex-1 flex-row items-center gap-3">
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Back"
              onPress={() => (onBack ? onBack() : onNavigate?.('More'))}
              className="h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-border bg-background active:opacity-75"
            >
              <ArrowLeftIcon color={colors.primary} size={20} />
            </Pressable>
            <View className="min-w-0 flex-1">
              <Text numberOfLines={1} className="text-[18px] font-extrabold tracking-tight text-primary-dark">
                My Profile
              </Text>
              <Text numberOfLines={1} className="mt-0.5 text-xs text-muted">
                Manage your account information
              </Text>
            </View>
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Refresh profile"
            disabled={loading}
            onPress={refreshProfile}
            className="h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary active:opacity-80"
          >
            <RefreshIcon color="#FFFFFF" size={18} />
          </Pressable>
        </View>
      </View>

      <ScrollView
        className="flex-1"
        contentContainerStyle={{
          paddingBottom: Math.max(insets.bottom, 8) + 96,
          paddingTop: 20,
        }}
        refreshControl={refreshControl}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View className="w-full max-w-[760px] self-center px-4">

        <View className="mb-4 overflow-hidden rounded-2xl border border-primary/20 bg-primary p-5">
          <View className="flex-row items-center">
            <View className="mr-4 h-[62px] w-[62px] items-center justify-center rounded-full border-2 border-secondary bg-white/10">
              <Text className="text-2xl font-extrabold text-white">{initial}</Text>
            </View>
            <View className="min-w-0 flex-1">
              <Text numberOfLines={1} className="text-lg font-extrabold text-white">
                {profile.name || profile.username || 'Your account'}
              </Text>
              <Text numberOfLines={1} className="mt-1 text-xs font-medium text-white/80">
                {profile.email || 'Email not provided'}
              </Text>
              <View className="mt-2 self-start rounded-full bg-white/15 px-2.5 py-1">
                <Text className="text-[10px] font-bold text-white">
                  {profile.role} · {profile.status}
                </Text>
              </View>
            </View>
          </View>
        </View>

        {loading ? (
          <View className="mb-4 gap-3 rounded-xl border border-border bg-surface p-4">
            <SkeletonText className="h-4 w-2/5" />
            <SkeletonText className="h-3 w-4/5" />
          </View>
        ) : null}
        {error ? (
          <View className="mb-4 rounded-xl border border-danger/30 bg-danger/5 p-3">
            <Text accessibilityRole="alert" className="text-xs font-semibold text-danger">{error}</Text>
          </View>
        ) : null}
        {notice ? (
          <View className="mb-4 rounded-xl border border-success/30 bg-success/5 p-3">
            <Text className="text-xs font-semibold text-success">{notice}</Text>
          </View>
        ) : null}

        <View className="mb-4 rounded-2xl border border-border bg-surface p-4">
          <View className="mb-4 flex-row items-center border-b border-border pb-3">
            <View className="mr-3 h-9 w-9 items-center justify-center rounded-xl bg-primary/10">
              <UserRoundIcon color={colors.primary} size={18} />
            </View>
            <View>
              <Text className="text-sm font-extrabold text-text">Personal information</Text>
              <Text className="mt-0.5 text-[11px] text-muted">Update your contact details</Text>
            </View>
          </View>
          <ProfileField
            label="Full name"
            value={profile.name}
            onChangeText={(value) => updateField('name', value)}
            placeholder="Enter your name"
          />
          <ProfileField
            label="Username"
            value={profile.username}
            placeholder="Username"
            editable={false}
          />
          <ProfileField
            label="Email address"
            value={profile.email}
            onChangeText={(value) => updateField('email', value)}
            placeholder="Enter your email"
            keyboardType="email-address"
          />
          <ProfileField
            label="Phone number"
            value={profile.phone}
            onChangeText={(value) => updateField('phone', value)}
            placeholder="Enter your phone number"
            keyboardType="phone-pad"
          />
          <ProfileField
            label="Address"
            value={profile.address}
            onChangeText={(value) => updateField('address', value)}
            placeholder="Enter your address"
            multiline
          />
          <Pressable
            accessibilityRole="button"
            disabled={saving}
            onPress={saveProfile}
            className={`h-12 flex-row items-center justify-center rounded-xl bg-primary active:opacity-80 ${saving ? 'opacity-60' : ''}`}
          >
            {saving ? <ActivityIndicator color="#FFFFFF" size="small" /> : <SaveIcon color="#FFFFFF" size={17} />}
            <Text className="ml-2 text-sm font-bold text-white">{saving ? 'Saving…' : 'Save profile'}</Text>
          </Pressable>
        </View>

        <View className="mb-4 rounded-2xl border border-border bg-surface p-4">
          <View className="mb-3 flex-row items-center border-b border-border pb-3">
            <View className="mr-3 h-9 w-9 items-center justify-center rounded-xl bg-secondary/15">
              <ShieldCheckIcon color={colors.secondary} size={18} />
            </View>
            <View>
              <Text className="text-sm font-extrabold text-text">Account details</Text>
              <Text className="mt-0.5 text-[11px] text-muted">Your account identity and contact information</Text>
            </View>
          </View>
          <View className="gap-3">
            <View className="flex-row items-center">
              <MailIcon color={colors.muted} size={17} />
              <Text className="ml-3 flex-1 text-xs text-muted">Email</Text>
              <Text numberOfLines={1} className="max-w-[60%] text-right text-xs font-semibold text-text">
                {profile.email || 'Not provided'}
              </Text>
            </View>
            <View className="flex-row items-center">
              <PhoneIcon color={colors.muted} size={17} />
              <Text className="ml-3 flex-1 text-xs text-muted">Phone</Text>
              <Text className="text-xs font-semibold text-text">{profile.phone || 'Not provided'}</Text>
            </View>
            <View className="flex-row items-start">
              <MapPinIcon color={colors.muted} size={17} />
              <Text className="ml-3 flex-1 text-xs text-muted">Address</Text>
              <Text className="max-w-[60%] text-right text-xs font-semibold text-text">
                {profile.address || 'Not provided'}
              </Text>
            </View>
            <View className="flex-row items-center">
              <ShieldCheckIcon color={colors.muted} size={17} />
              <Text className="ml-3 flex-1 text-xs text-muted">Account ID</Text>
              <Text numberOfLines={1} className="max-w-[60%] text-right text-xs font-semibold text-text">
                {profile.userId || 'Not available'}
              </Text>
            </View>
          </View>
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Open logout confirmation"
          onPress={confirmLogout}
          className="mb-4 h-12 flex-row items-center justify-center rounded-xl border border-danger/30 bg-surface active:bg-danger/5"
        >
          <LogOutIcon color={colors.danger} size={18} />
          <Text className="ml-2 text-sm font-bold text-danger">Log out</Text>
        </Pressable>
      </View>
      </ScrollView>

      <Modal
        visible={logoutConfirmOpen}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setLogoutConfirmOpen(false)}
      >
        <View className="flex-1 items-center justify-center bg-black/50 px-6">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Dismiss logout confirmation"
            onPress={() => setLogoutConfirmOpen(false)}
            className="absolute inset-0"
          />
          <View className="w-full max-w-[380px] items-center rounded-3xl border border-border bg-surface p-6 shadow-2xl">
            <View className="h-14 w-14 items-center justify-center rounded-full bg-danger/10">
              <LogOutIcon color={colors.danger} size={24} />
            </View>
            <Text className="mt-4 text-center text-xl font-black text-text">Log out?</Text>
            <Text className="mt-2 text-center text-sm leading-6 text-muted">
              Are you sure you want to log out of your account?
            </Text>
            <View className="mt-6 w-full flex-row gap-3">
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Cancel logout"
                onPress={() => setLogoutConfirmOpen(false)}
                className="h-12 flex-1 items-center justify-center rounded-xl border border-border bg-surface active:opacity-75"
              >
                <Text className="text-sm font-bold text-text">Cancel</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Confirm logout"
                onPress={() => {
                  setLogoutConfirmOpen(false);
                  onLogout?.();
                }}
                className="h-12 flex-1 items-center justify-center rounded-xl bg-danger active:opacity-80"
              >
                <Text className="text-sm font-extrabold text-surface">Log out</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}