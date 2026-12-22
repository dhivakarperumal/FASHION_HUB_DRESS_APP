import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import useKeyboardBottomPadding from '../../../Auth/useKeyboardBottomPadding';
import ChevronDownIcon from 'lucide-react-native/icons/chevron-down';
import MapPinIcon from 'lucide-react-native/icons/map-pin';
import PencilIcon from 'lucide-react-native/icons/pencil';
import PlusIcon from 'lucide-react-native/icons/plus';
import Trash2Icon from 'lucide-react-native/icons/trash-2';
import XIcon from 'lucide-react-native/icons/x';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import api from '../../../api';
import { colors } from '../../../theme/colors';
import { SkeletonBlock } from '../../Components/Skeleton';
import { showToast } from '../../Components/Toast';
import {
  addressesCacheKey,
  getCachedData,
  hasCachedData,
  setCachedData,
} from '../../utils/screenCache';

const EMPTY_ADDRESS = {
  name: '',
  email: '',
  phone: '',
  street: '',
  city: '',
  state: '',
  country: 'India',
  pinCode: '',
};

const ADDRESS_FIELDS = [
  ['name', 'Full name', 'Your full name', 'name'],
  ['email', 'Email address', 'you@example.com', 'email'],
  ['phone', 'Phone number', 'Your phone number', 'tel'],
  ['street', 'Street address', 'House number and street', 'street-address'],
  ['city', 'City', 'Your city', 'address-level2'],
  ['state', 'State', 'Your state', 'address-level1'],
  ['country', 'Country', 'Country', 'country-name'],
  ['pinCode', 'PIN code', '6-digit PIN code', 'postal-code'],
];

const INDIAN_STATES_AND_TERRITORIES = [
  'Andaman and Nicobar Islands',
  'Andhra Pradesh',
  'Arunachal Pradesh',
  'Assam',
  'Bihar',
  'Chandigarh',
  'Chhattisgarh',
  'Dadra and Nagar Haveli and Daman and Diu',
  'Delhi',
  'Goa',
  'Gujarat',
  'Haryana',
  'Himachal Pradesh',
  'Jammu and Kashmir',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Ladakh',
  'Lakshadweep',
  'Madhya Pradesh',
  'Maharashtra',
  'Manipur',
  'Meghalaya',
  'Mizoram',
  'Nagaland',
  'Odisha',
  'Puducherry',
  'Punjab',
  'Rajasthan',
  'Sikkim',
  'Tamil Nadu',
  'Telangana',
  'Tripura',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal',
];

export default function ProfileAddresses({
  profile,
  refreshToken = 0,
  onRefreshComplete,
}) {
  const insets = useSafeAreaInsets();
  const keyboardBottomPadding = useKeyboardBottomPadding();
  const { height: windowHeight } = useWindowDimensions();
  const sheetHeight = Math.max(
    0,
    Math.min(
      windowHeight * 0.92,
      windowHeight - insets.top - insets.bottom - 24,
    ),
  );
  const cacheKey = addressesCacheKey(profile?.user_id ?? profile?.id);
  const [addresses, setAddresses] = useState(
    () => getCachedData(cacheKey) || [],
  );
  const [loading, setLoading] = useState(() => !hasCachedData(cacheKey));
  const [loadError, setLoadError] = useState('');
  const [retryKey, setRetryKey] = useState(0);
  const [editorVisible, setEditorVisible] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [stateDropdownOpen, setStateDropdownOpen] = useState(false);
  const [draft, setDraft] = useState(EMPTY_ADDRESS);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [addressToDelete, setAddressToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const isInitialLoad = !refreshToken && !retryKey;
    if (isInitialLoad && hasCachedData(cacheKey)) {
      setAddresses(getCachedData(cacheKey));
      setLoading(false);
      return undefined;
    }

    let active = true;
    setLoading(true);
    setLoadError('');
    api
      .get('/auth/me/addresses')
      .then(({ data }) => {
        if (!Array.isArray(data?.addresses)) {
          throw new TypeError('The saved addresses response was invalid.');
        }
        setCachedData(cacheKey, data.addresses);
        if (active) setAddresses(data.addresses);
      })
      .catch(error => {
        if (!active) return;
        console.error('[Profile] Could not load saved addresses:', error);
        setLoadError(error?.message || 'Could not load your saved addresses.');
      })
      .finally(() => {
        if (active) {
          setLoading(false);
          if (refreshToken) onRefreshComplete?.(refreshToken, 'addresses');
        }
      });

    return () => {
      active = false;
    };
  }, [cacheKey, onRefreshComplete, refreshToken, retryKey]);

  const startAdd = () => {
    setEditingId(null);
    setStateDropdownOpen(false);
    setDraft({
      ...EMPTY_ADDRESS,
      name: profile.name || '',
      email: profile.email || '',
      phone: profile.phone || '',
    });
    setFormError('');
    setEditorVisible(true);
  };

  const startEdit = address => {
    setEditingId(address.id);
    setStateDropdownOpen(false);
    setDraft({
      ...EMPTY_ADDRESS,
      ...address,
      pinCode: String(address.pinCode ?? address.pincode ?? ''),
    });
    setFormError('');
    setEditorVisible(true);
  };

  const validateAddress = () => {
    if (draft.name.trim().length < 2) return 'Enter a valid full name.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(draft.email.trim())) {
      return 'Enter a valid email address.';
    }
    if (draft.phone.trim().length < 6 || draft.phone.trim().length > 32) {
      return 'Enter a valid phone number.';
    }
    if (
      !draft.street.trim() ||
      !draft.city.trim() ||
      !draft.state.trim() ||
      !draft.country.trim()
    ) {
      return 'Complete each delivery address field.';
    }
    if (!/^\d{6}$/.test(draft.pinCode.trim())) {
      return 'Enter a valid 6-digit PIN code.';
    }
    return '';
  };

  const saveAddress = async () => {
    const validationError = validateAddress();
    if (validationError) {
      setFormError(validationError);
      showToast({
        type: 'error',
        title: 'Check address',
        message: validationError,
      });
      return;
    }
    const isEditing = Boolean(editingId);
    setSaving(true);
    setFormError('');
    try {
      const { data } = isEditing
        ? await api.put(
            `/auth/me/addresses/${encodeURIComponent(editingId)}`,
            draft,
          )
        : await api.post('/auth/me/addresses', draft);
      if (!Array.isArray(data?.addresses)) {
        throw new TypeError('The saved addresses response was invalid.');
      }
      setCachedData(cacheKey, data.addresses);
      setAddresses(data.addresses);
      setEditorVisible(false);
      setEditingId(null);
      setStateDropdownOpen(false);
      showToast({
        type: 'success',
        title: isEditing ? 'Address updated' : 'Address added',
        message: isEditing
          ? 'Your delivery address has been updated.'
          : 'New delivery address saved to your account.',
      });
    } catch (error) {
      const message = error?.message || 'Could not save this address.';
      setFormError(message);
      showToast({ type: 'error', title: 'Save failed', message });
    } finally {
      setSaving(false);
    }
  };

  const deleteAddress = async () => {
    if (!addressToDelete || deleting) return;
    setDeleting(true);
    setLoadError('');
    try {
      const { data } = await api.delete(
        `/auth/me/addresses/${encodeURIComponent(addressToDelete.id)}`,
      );
      if (!Array.isArray(data?.addresses)) {
        throw new TypeError('The saved addresses response was invalid.');
      }
      setCachedData(cacheKey, data.addresses);
      setAddresses(data.addresses);
      setAddressToDelete(null);
      showToast({
        type: 'info',
        title: 'Address deleted',
        message: 'Saved delivery address removed.',
      });
    } catch (error) {
      const message = error?.message || 'Could not delete this address.';
      setLoadError(message);
      setAddressToDelete(null);
      showToast({ type: 'error', title: 'Delete failed', message });
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <View className="p-4">
        <View className="flex-row items-start justify-between border-b border-border pb-4">
          <View className="mr-3 flex-1">
            <Text className="text-[10px] font-extrabold uppercase tracking-[1.4px] text-primary">
              Delivery details
            </Text>
            <Text className="mt-1 font-serif text-xl font-extrabold text-primary-dark">
              Saved addresses
            </Text>
            <Text className="mt-1 text-xs leading-5 text-muted">
              Manage the addresses available for your orders.
            </Text>
          </View>
          <Pressable
            accessibilityRole="button"
            onPress={startAdd}
            className="min-h-10 flex-row items-center rounded-lg bg-primary px-3"
          >
            <PlusIcon color="#FFFFFF" size={15} />
            <Text className="ml-1.5 text-[10px] font-bold text-surface">
              Add
            </Text>
          </Pressable>
        </View>

        {loading && !addresses.length ? (
          <View
            accessibilityRole="progressbar"
            accessibilityLabel="Loading saved addresses"
            className="mt-4 gap-3"
          >
            <SkeletonBlock className="h-24 w-full rounded-xl" />
            <SkeletonBlock className="h-24 w-full rounded-xl" />
          </View>
        ) : loadError && !addresses.length ? (
          <View className="mt-4 rounded-xl border border-danger/20 bg-danger/5 p-4">
            <Text accessibilityRole="alert" className="text-xs text-danger">
              {loadError}
            </Text>
            <Pressable
              accessibilityRole="button"
              onPress={() => setRetryKey(current => current + 1)}
              className="mt-2 self-start"
            >
              <Text className="text-xs font-bold text-primary">Try again</Text>
            </Pressable>
          </View>
        ) : addresses.length ? (
          <>
            {loadError ? (
              <Text
                accessibilityRole="alert"
                className="mt-4 text-xs text-danger"
              >
                {loadError}
              </Text>
            ) : null}
            <View className="mt-4 gap-3">
              {addresses.map(address => (
                <View
                  key={address.id}
                  className="rounded-2xl border border-border bg-surface p-4"
                >
                  <View className="flex-row items-start">
                    <View className="h-9 w-9 items-center justify-center rounded-full bg-primary/5">
                      <MapPinIcon color={colors.primary} size={17} />
                    </View>
                    <View className="ml-3 min-w-0 flex-1">
                      <View className="flex-row flex-wrap items-center gap-2">
                        <Text className="text-sm font-extrabold text-primary-dark">
                          {address.name}
                        </Text>
                        {address.isDefault ? (
                          <Text className="rounded-full bg-success/10 px-2 py-1 text-[9px] font-bold text-success">
                            Default
                          </Text>
                        ) : null}
                      </View>
                      <Text className="mt-2 text-xs leading-5 text-text">
                        {[
                          address.street,
                          address.city,
                          address.state,
                          address.country,
                          address.pinCode || address.pincode,
                        ]
                          .filter(Boolean)
                          .join(', ')}
                      </Text>
                      <Text className="mt-2 text-[10px] text-muted">
                        {[address.phone, address.email]
                          .filter(Boolean)
                          .join(' · ')}
                      </Text>
                    </View>
                  </View>
                  <View className="mt-3 flex-row justify-end gap-2 border-t border-border pt-3">
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`Edit address for ${address.name}`}
                      onPress={() => startEdit(address)}
                      className="min-h-9 flex-row items-center rounded-lg bg-primary/5 px-3"
                    >
                      <PencilIcon color={colors.primary} size={14} />
                      <Text className="ml-1.5 text-[10px] font-bold text-primary">
                        Edit
                      </Text>
                    </Pressable>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`Delete address for ${address.name}`}
                      onPress={() => setAddressToDelete(address)}
                      className="min-h-9 flex-row items-center rounded-lg border border-danger/20 px-3"
                    >
                      <Trash2Icon color={colors.danger} size={14} />
                      <Text className="ml-1.5 text-[10px] font-bold text-danger">
                        Delete
                      </Text>
                    </Pressable>
                  </View>
                </View>
              ))}
            </View>
          </>
        ) : (
          <View className="mt-4 items-center rounded-xl border border-dashed border-border bg-background px-5 py-8">
            <MapPinIcon color={colors.primary} size={26} />
            <Text className="mt-3 text-sm font-bold text-primary-dark">
              No saved addresses
            </Text>
            <Text className="mt-1 text-center text-xs leading-5 text-muted">
              Add an address to make future checkouts faster.
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Add your first address"
              onPress={startAdd}
              className="mt-4 min-h-10 items-center justify-center rounded-lg bg-primary px-4"
            >
              <Text className="text-xs font-bold text-surface">
                Add your first address
              </Text>
            </Pressable>
          </View>
        )}
      </View>

      <Modal
        visible={editorVisible}
        transparent
        animationType="slide"
        statusBarTranslucent
        onRequestClose={() => {
          if (!saving) setEditorVisible(false);
        }}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          className="flex-1"
        >
          <View
            className="flex-1 justify-end bg-primary-dark/55"
            style={{
              paddingTop: insets.top + 12,
              paddingBottom: insets.bottom + 12,
            }}
          >
            <View
              style={{ height: sheetHeight }}
              className="w-full overflow-hidden rounded-t-2xl bg-surface"
            >
            <View className="flex-row items-center justify-between border-b border-secondary/30 bg-primary-dark px-4 py-4">
              <View className="flex-1">
                <Text className="text-[10px] font-extrabold uppercase tracking-[1.4px] text-secondary">
                  Delivery details
                </Text>
                <Text className="mt-1 font-serif text-xl font-extrabold text-surface">
                  {editingId ? 'Edit address' : 'Add new address'}
                </Text>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Close address form"
                disabled={saving}
                onPress={() => {
                  setStateDropdownOpen(false);
                  setEditorVisible(false);
                }}
                className="h-9 w-9 items-center justify-center rounded-full active:bg-surface/10"
              >
                <XIcon color="#FFFFFF" size={18} />
              </Pressable>
            </View>
            <ScrollView
              className="flex-1"
              keyboardShouldPersistTaps="handled"
              contentContainerClassName="gap-3 px-4 py-4"
              contentContainerStyle={{
                paddingBottom: Math.max(20, keyboardBottomPadding),
              }}
              showsVerticalScrollIndicator={false}
            >
              {ADDRESS_FIELDS.map(
                ([field, label, placeholder, autoComplete]) => (
                  <View key={field}>
                    <Text className="text-xs font-bold text-primary-dark">
                      {label} *
                    </Text>
                    {field === 'state' ? (
                      <>
                        <Pressable
                          accessibilityRole="button"
                          accessibilityLabel="Select state"
                          accessibilityState={{ expanded: stateDropdownOpen }}
                          onPress={() =>
                            setStateDropdownOpen(current => !current)
                          }
                          className="mt-1 min-h-11 flex-row items-center justify-between rounded-xl border border-border bg-surface px-3"
                        >
                          <Text
                            className={`text-sm ${
                              draft.state ? 'text-text' : 'text-muted'
                            }`}
                          >
                            {draft.state || 'Select your state'}
                          </Text>
                          <ChevronDownIcon
                            color={colors.primary}
                            size={18}
                            strokeWidth={2}
                          />
                        </Pressable>
                        {stateDropdownOpen ? (
                          <View className="mt-2 overflow-hidden rounded-xl border border-border bg-surface">
                            <ScrollView
                              className="max-h-52"
                              nestedScrollEnabled
                              keyboardShouldPersistTaps="handled"
                              showsVerticalScrollIndicator
                            >
                              {INDIAN_STATES_AND_TERRITORIES.map(state => (
                                <Pressable
                                  key={state}
                                  accessibilityRole="button"
                                  accessibilityLabel={`State option: ${state}`}
                                  accessibilityState={{
                                    selected: draft.state === state,
                                  }}
                                  onPress={() => {
                                    setDraft(current => ({
                                      ...current,
                                      state,
                                    }));
                                    setStateDropdownOpen(false);
                                    setFormError('');
                                  }}
                                  className={`min-h-11 justify-center border-b border-border px-3 ${
                                    draft.state === state ? 'bg-primary/10' : ''
                                  }`}
                                >
                                  <Text
                                    className={`text-sm ${
                                      draft.state === state
                                        ? 'font-bold text-primary'
                                        : 'text-text'
                                    }`}
                                  >
                                    {state}
                                  </Text>
                                </Pressable>
                              ))}
                            </ScrollView>
                          </View>
                        ) : null}
                      </>
                    ) : (
                      <TextInput
                        accessibilityLabel={label}
                        value={String(draft[field] || '')}
                        onChangeText={value => {
                          setDraft(current => ({ ...current, [field]: value }));
                          setFormError('');
                        }}
                        placeholder={placeholder}
                        placeholderTextColor={colors.muted}
                        autoComplete={autoComplete}
                        autoCapitalize={
                          field === 'email' || field === 'pinCode'
                            ? 'none'
                            : 'words'
                        }
                        autoCorrect={field !== 'email'}
                        keyboardType={
                          field === 'email'
                            ? 'email-address'
                            : field === 'phone'
                            ? 'phone-pad'
                            : field === 'pinCode'
                            ? 'number-pad'
                            : 'default'
                        }
                        maxLength={field === 'pinCode' ? 6 : undefined}
                        className="mt-1 min-h-11 rounded-xl border border-border bg-surface px-3 text-sm text-text"
                      />
                    )}
                  </View>
                ),
              )}
              {formError ? (
                <Text accessibilityRole="alert" className="text-xs text-danger">
                  {formError}
                </Text>
              ) : null}
            </ScrollView>
            <View className="flex-row gap-2 border-t border-border bg-surface px-4 py-3">
              <Pressable
                accessibilityRole="button"
                disabled={saving}
                onPress={() => {
                  setStateDropdownOpen(false);
                  setEditorVisible(false);
                }}
                className="min-h-11 flex-1 items-center justify-center rounded-xl border border-border"
              >
                <Text className="text-xs font-bold text-primary-dark">
                  Cancel
                </Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ disabled: saving }}
                disabled={saving}
                onPress={saveAddress}
                className="min-h-11 flex-1 flex-row items-center justify-center rounded-xl bg-primary"
              >
                {saving ? (
                  <ActivityIndicator color="#FFFFFF" size="small" />
                ) : (
                  <Text className="text-xs font-bold text-surface">
                    {editingId ? 'Save changes' : 'Save address'}
                  </Text>
                )}
              </Pressable>
              </View>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      <Modal
        visible={Boolean(addressToDelete)}
        transparent
        animationType="fade"
        onRequestClose={() => {
          if (!deleting) setAddressToDelete(null);
        }}
      >
        <View className="flex-1 items-center justify-center bg-black/50 px-5">
          <View className="w-full rounded-2xl bg-surface p-5">
            <Text className="text-lg font-extrabold text-primary-dark">
              Delete this address?
            </Text>
            <Text className="mt-2 text-sm leading-5 text-muted">
              The saved address for {addressToDelete?.name} will be removed.
            </Text>
            <View className="mt-5 flex-row justify-end gap-2">
              <Pressable
                accessibilityRole="button"
                disabled={deleting}
                onPress={() => setAddressToDelete(null)}
                className="min-h-10 items-center justify-center rounded-xl border border-border px-4"
              >
                <Text className="text-xs font-bold text-primary-dark">
                  Keep address
                </Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                disabled={deleting}
                onPress={deleteAddress}
                className="min-h-10 min-w-24 items-center justify-center rounded-xl bg-danger px-4"
              >
                {deleting ? (
                  <ActivityIndicator color="#FFFFFF" size="small" />
                ) : (
                  <Text className="text-xs font-bold text-surface">
                    Delete address
                  </Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
}
