import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Animated,
  Easing,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import ArrowLeftIcon from 'lucide-react-native/icons/arrow-left';
import ChevronRightIcon from 'lucide-react-native/icons/chevron-right';
import BadgeCheckIcon from 'lucide-react-native/icons/badge-check';
import CircleAlertIcon from 'lucide-react-native/icons/circle-alert';
import GiftIcon from 'lucide-react-native/icons/gift';
import HeartIcon from 'lucide-react-native/icons/heart';
import PencilIcon from 'lucide-react-native/icons/square-pen';
import PercentIcon from 'lucide-react-native/icons/percent';
import RefreshIcon from 'lucide-react-native/icons/refresh-cw';
import SearchIcon from 'lucide-react-native/icons/search';
import ShoppingBagIcon from 'lucide-react-native/icons/shopping-bag';
import ShoppingCartIcon from 'lucide-react-native/icons/shopping-cart';
import SparklesIcon from 'lucide-react-native/icons/sparkles';
import StarIcon from 'lucide-react-native/icons/star';
import TagIcon from 'lucide-react-native/icons/tag';
import TrashIcon from 'lucide-react-native/icons/trash-2';
import XIcon from 'lucide-react-native/icons/x';
import ZapIcon from 'lucide-react-native/icons/zap';
import api from '../../api';
import { colors } from '../../theme/colors';

const ICON_OPTIONS = {
  Tag: TagIcon,
  Sparkles: SparklesIcon,
  ShoppingBag: ShoppingBagIcon,
  Gift: GiftIcon,
  Zap: ZapIcon,
  Percent: PercentIcon,
  Heart: HeartIcon,
  Star: StarIcon,
  ShoppingCart: ShoppingCartIcon,
};

const EMPTY_FORM = {
  title: '',
  offer_percentage: '',
  description: '',
  icon: 'Tag',
  status: 'active',
  show_in_header: false,
};

export default function TopTageoffers({ onNavigate, onBack }) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [offers, setOffers] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [dialog, setDialog] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [deletingId, setDeletingId] = useState(null);
  const [updatingHeaderIds, setUpdatingHeaderIds] = useState([]);
  const pulse = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration: 1200,
          easing: Easing.out(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0,
          duration: 0,
          useNativeDriver: true,
        }),
      ]),
    );
    animation.start();
    return () => animation.stop();
  }, [pulse]);

  const fetchOffers = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/offers/admin');
      setOffers(Array.isArray(data?.offers) ? data.offers : []);
    } catch (error) {
      Alert.alert('Could not load offers', error?.message || 'Please try again.');
      setOffers([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchOffers();
  }, [fetchOffers]);

  const filteredOffers = useMemo(() => {
    const query = search.trim().toLowerCase();
    return (offers || []).filter((offer) => {
      const matchesSearch = !query
        || String(offer.title || '').toLowerCase().includes(query)
        || String(offer.id || '').toLowerCase().includes(query);
      const matchesStatus = statusFilter === 'all'
        || (statusFilter === 'header'
          ? offer.status === 'active' && Boolean(offer.show_in_header)
          : offer.status === statusFilter);
      return matchesSearch && matchesStatus;
    });
  }, [offers, search, statusFilter]);

  const openForm = (offer = null) => {
    setDialog({ mode: offer ? 'edit' : 'create', offer });
    setForm(offer ? {
      title: offer.title || '',
      offer_percentage: String(offer.offer_percentage ?? ''),
      description: offer.description || '',
      icon: offer.icon || 'Tag',
      status: offer.status || 'active',
      show_in_header: Boolean(offer.show_in_header),
    } : { ...EMPTY_FORM });
  };

  const saveOffer = async () => {
    const percentage = Number(form.offer_percentage);
    if (!form.title.trim()) {
      Alert.alert('Offer title required', 'Enter an offer title.');
      return;
    }
    if (!Number.isFinite(percentage) || percentage < 0 || percentage > 100) {
      Alert.alert('Invalid discount', 'Offer percentage must be between 0 and 100.');
      return;
    }
    setSaving(true);
    try {
      const payload = { ...form, title: form.title.trim(), offer_percentage: percentage };
      if (dialog?.mode === 'edit') await api.put(`/offers/${dialog.offer.id}`, payload);
      else await api.post('/offers', payload);
      setDialog(null);
      await fetchOffers();
      Alert.alert(dialog?.mode === 'edit' ? 'Offer updated' : 'Offer created');
    } catch (error) {
      Alert.alert('Could not save offer', error?.message || 'Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const deleteOffer = (offer) => {
    Alert.alert(
      'Delete offer',
      `Delete "${offer.title}"? This cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            setDeletingId(offer.id);
            try {
              await api.delete(`/offers/${offer.id}`);
              setOffers((current) => (current || []).filter((item) => item.id !== offer.id));
            } catch (error) {
              Alert.alert('Could not delete offer', error?.message || 'Please try again.');
            } finally {
              setDeletingId(null);
            }
          },
        },
      ],
    );
  };

  const updateHeaderVisibility = async (offer, showInHeader) => {
    const previous = Boolean(offer.show_in_header);
    setUpdatingHeaderIds((current) => [...current, offer.id]);
    setOffers((current) => (current || []).map((item) =>
      item.id === offer.id ? { ...item, show_in_header: showInHeader } : item,
    ));
    try {
      await api.patch(`/offers/${offer.id}/header`, { show_in_header: showInHeader });
    } catch (error) {
      setOffers((current) => (current || []).map((item) =>
        item.id === offer.id ? { ...item, show_in_header: previous } : item,
      ));
      Alert.alert('Could not update header visibility', error?.message || 'Please try again.');
    } finally {
      setUpdatingHeaderIds((current) => current.filter((id) => id !== offer.id));
    }
  };

  const allOffers = offers || [];
  const activeCount = allOffers.filter((offer) => offer.status === 'active').length;
  const inactiveCount = allOffers.filter((offer) => offer.status !== 'active').length;
  const headerOfferCount = allOffers.filter((offer) =>
    offer.status === 'active' && Boolean(offer.show_in_header),
  ).length;
  const stats = [
    { key: 'all', label: 'Total offers', value: allOffers.length, sub: 'All promotions', color: colors.primary, icon: TagIcon, iconBgClass: 'bg-primary', glowClass: 'bg-primary/10', borderClass: 'border-primary/20', pillBgClass: 'bg-primary/10', pillTextClass: 'text-primary' },
    { key: 'active', label: 'Live now', value: activeCount, sub: 'Currently active', color: colors.success, icon: BadgeCheckIcon, iconBgClass: 'bg-success', glowClass: 'bg-success/10', borderClass: 'border-success/20', pillBgClass: 'bg-success/10', pillTextClass: 'text-success' },
    { key: 'inactive', label: 'Inactive', value: inactiveCount, sub: 'Not currently active', color: colors.warning, icon: CircleAlertIcon, iconBgClass: 'bg-warning', glowClass: 'bg-warning/10', borderClass: 'border-warning/20', pillBgClass: 'bg-warning/10', pillTextClass: 'text-warning' },
    { key: 'header', label: 'Header offers', value: headerOfferCount, sub: 'Selected for website', color: '#7044A5', icon: ShoppingBagIcon, iconBgClass: 'bg-[#7044A5]', glowClass: 'bg-[#7044A5]/10', borderClass: 'border-[#7044A5]/20', pillBgClass: 'bg-[#7044A5]/10', pillTextClass: 'text-[#5B358A]' },
  ];

  return (
    <View className="w-full flex-1">
      <View className="z-10 w-full border-b border-border bg-surface shadow-sm">
        <View className="min-h-16 w-full max-w-[1080px] flex-row items-center justify-between gap-3 self-center px-4 py-2.5">
          <View className="min-w-0 flex-1 flex-row items-center gap-3">
            <Pressable
              accessibilityLabel="Go back"
              accessibilityRole="button"
              onPress={() => (onBack ? onBack() : onNavigate?.('More'))}
              className="h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-border bg-background active:opacity-75"
            >
              <ArrowLeftIcon color={colors.primary} size={20} />
            </Pressable>
            <View className="min-w-0 flex-1">
              <Text
                numberOfLines={1}
                className="text-[18px] font-extrabold tracking-tight text-primary-dark"
              >
                Top Tag Offers
              </Text>
              <Text numberOfLines={1} className="mt-0.5 text-xs text-muted">
                {loading && offers === null
                  ? 'Manage promotions and website header offers.'
                  : `${allOffers.length} offers · ${headerOfferCount} in header`}
              </Text>
            </View>
          </View>

          <View className="shrink-0 flex-row items-center gap-2">
            <Pressable
              accessibilityLabel="Refresh offers"
              accessibilityRole="button"
              className="h-10 w-10 items-center justify-center rounded-xl border border-border bg-background active:opacity-75 disabled:opacity-50"
              disabled={loading}
              onPress={fetchOffers}
            >
              <RefreshIcon color={colors.primary} size={18} />
            </Pressable>
          </View>
        </View>
      </View>

      <ScrollView
        className="flex-1"
        contentContainerClassName="pb-28 pt-5"
        showsVerticalScrollIndicator={false}
      >
        <View className="w-full max-w-[1080px] self-center px-4">
          {loading && offers === null ? (
            <View className="min-h-52 items-center justify-center rounded-2xl border border-border bg-surface">
              <ActivityIndicator color={colors.primary} />
              <Text className="mt-3 text-xs font-bold text-muted">Loading offers...</Text>
            </View>
          ) : (
            <>
      <View className="flex-row flex-wrap justify-between gap-y-3">
        {stats.map((stat) => {
          const Icon = stat.icon;
          const selected = statusFilter === stat.key;
          return (
            <Pressable
              key={stat.key}
              onPress={() => setStatusFilter(stat.key)}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              className={`relative min-h-[144px] justify-between overflow-hidden rounded-[22px] border bg-surface p-3.5 shadow-sm active:scale-[0.98] active:opacity-85 w-[48.5%] ${selected ? 'border-2 border-accent' : stat.borderClass}`}
            >
              <View pointerEvents="none" className={`absolute -right-7 -top-7 h-24 w-24 rounded-full ${stat.glowClass}`} />
              <View pointerEvents="none" className={`absolute -bottom-8 -right-4 h-16 w-16 rounded-full opacity-60 ${stat.glowClass}`} />

              <View className="z-10 flex-row items-center justify-between">
                <View className={`h-11 w-11 items-center justify-center rounded-2xl shadow-sm ${stat.iconBgClass}`}>
                  <Icon color={colors.surface} size={20} strokeWidth={2.2} />
                </View>
                <View className="h-7 w-7 items-center justify-center rounded-full border border-border/60 bg-surface/90">
                  <ChevronRightIcon color={stat.color} size={15} strokeWidth={2.4} />
                </View>
              </View>

              <View className="z-10 mt-3.5">
                <Text numberOfLines={1} className="text-[11px] font-bold uppercase tracking-[0.4px] text-muted">
                  {stat.label}
                </Text>
                <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} className="mt-1 text-[24px] font-black tracking-tight text-primary-dark">
                  {stat.value}
                </Text>
              </View>

              <View className={`z-10 mt-2.5 max-w-full flex-row items-center gap-1.5 self-start rounded-full px-2.5 py-1 ${stat.pillBgClass}`}>
                <View className={`h-1.5 w-1.5 shrink-0 rounded-full ${stat.iconBgClass}`} />
                <Text numberOfLines={1} className={`shrink text-[10px] font-bold ${stat.pillTextClass}`}>
                  {stat.sub}
                </Text>
              </View>
            </Pressable>
          );
        })}
      </View>

      <View className="mt-4 flex-row items-center gap-2">
        <View className="h-12 flex-1 flex-row items-center rounded-xl border border-border bg-surface px-3">
          <SearchIcon color={colors.muted} size={18} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Search offers..."
            placeholderTextColor={colors.muted}
            className="h-12 flex-1 px-3 text-sm text-text"
          />
        </View>
      </View>

      {filteredOffers.length === 0 ? (
        <View className="mt-4 min-h-52 items-center justify-center rounded-2xl border border-border bg-surface px-6">
          <TagIcon color={colors.muted} size={28} />
          <Text className="mt-3 text-sm font-bold text-primary">
            {allOffers.length ? 'No matching offers' : 'Your next big offer starts here'}
          </Text>
          <Text className="mt-1 text-center text-xs text-muted">
            {allOffers.length ? 'Try changing the search or status filter.' : 'Create a promotion to highlight your best deals.'}
          </Text>
        </View>
      ) : (
        <View className={width >= 700 ? 'mt-4 flex-row flex-wrap gap-3' : 'mt-4 gap-3'}>
          {filteredOffers.map((offer) => {
            const Icon = ICON_OPTIONS[offer.icon] || TagIcon;
            const updatingHeader = updatingHeaderIds.includes(offer.id);
            return (
              <Pressable
                key={offer.id}
                onPress={() => setDialog({ mode: 'view', offer })}
                className={`${width >= 700 ? 'w-[48%]' : 'w-full'} rounded-2xl border border-border bg-surface p-4`}
              >
                <View className="flex-row items-start">
                  <View className="h-12 w-12 items-center justify-center rounded-xl bg-primary/10">
                    <Icon color={colors.primary} size={20} />
                  </View>
                  <View className="ml-3 flex-1">
                    <Text numberOfLines={1} className="text-sm font-bold text-text">{offer.title}</Text>
                    <Text className="mt-1 text-[10px] text-muted">Offer ID #{offer.id}</Text>
                  </View>
                  <Text className={`rounded-full px-2 py-1 text-[9px] font-bold ${offer.status === 'active' ? 'bg-success/10 text-success' : 'bg-background text-muted'}`}>
                    {offer.status === 'active' ? 'Active' : 'Inactive'}
                  </Text>
                </View>
                <Text className="mt-4 self-start rounded-lg bg-warning/15 px-3 py-1.5 text-sm font-black text-warning">
                  {Number(offer.offer_percentage)}% OFF
                </Text>
                <View className="mt-3 flex-row items-center justify-between">
                  <Text className="flex-1 pr-2 text-xs text-muted">Show in website header</Text>
                  <Switch
                    value={Boolean(offer.show_in_header)}
                    disabled={updatingHeader}
                    onValueChange={(value) => updateHeaderVisibility(offer, value)}
                    trackColor={{ false: colors.border, true: colors.primary }}
                  />
                </View>
                <Text numberOfLines={2} className="mt-3 min-h-10 text-xs leading-5 text-muted">
                  {offer.description || 'No description provided.'}
                </Text>
                <View className="mt-3 flex-row justify-end gap-1 border-t border-border pt-2">
                  <Pressable onPress={() => openForm(offer)} className="h-9 w-9 items-center justify-center rounded-lg bg-background">
                    <PencilIcon color={colors.info} size={15} />
                  </Pressable>
                  <Pressable disabled={deletingId === offer.id} onPress={() => deleteOffer(offer)} className="h-9 w-9 items-center justify-center rounded-lg bg-danger/10">
                    <TrashIcon color={colors.danger} size={15} />
                  </Pressable>
                </View>
              </Pressable>
            );
          })}
        </View>
      )}
            </>
          )}
        </View>
      </ScrollView>

      <View
        pointerEvents="box-none"
        style={[styles.fabContainer, { bottom: Math.max(insets.bottom, 8) + 78 }]}
      >
        <Animated.View
          pointerEvents="none"
          style={[
            styles.fabPulse,
            {
              opacity: pulse.interpolate({
                inputRange: [0, 1],
                outputRange: [0.38, 0],
              }),
              transform: [{
                scale: pulse.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0.72, 1.75],
                }),
              }],
            },
          ]}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Add offer"
          onPress={() => openForm()}
          style={styles.fab}
        >
          <Text style={styles.fabText}>+</Text>
        </Pressable>
      </View>

      <Modal visible={Boolean(dialog)} transparent animationType="slide" onRequestClose={() => setDialog(null)} statusBarTranslucent>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} className="flex-1 justify-end">
          <Pressable onPress={() => !saving && setDialog(null)} className="absolute inset-0 bg-black/50" />
          <View
            className="rounded-t-[26px] bg-surface"
            style={{ maxHeight: height - insets.top - 12, marginTop: insets.top + 12, paddingBottom: insets.bottom || 16 }}
          >
            <View className="mt-2 h-1 w-[38px] self-center rounded-full bg-border" />
            <View className="flex-row items-start justify-between px-5 py-4">
              <View className="flex-1 pr-3">
                <Text className="text-[10px] font-bold uppercase text-primary">Top Tag Offers</Text>
                <Text className="mt-1 text-xl font-black text-text">
                  {dialog?.mode === 'view' ? dialog.offer.title : dialog?.mode === 'edit' ? 'Edit Offer' : 'Create New Offer'}
                </Text>
              </View>
              <Pressable disabled={saving} onPress={() => setDialog(null)} className="h-9 w-9 items-center justify-center rounded-full bg-background">
                <XIcon color={colors.muted} size={18} />
              </Pressable>
            </View>
            {dialog?.mode === 'view' ? (
              <ScrollView className="px-5" contentContainerClassName="pb-4">
                <View className="rounded-2xl bg-primary/10 p-4">
                  <Text className="text-2xl font-black text-primary-dark">{Number(dialog.offer.offer_percentage)}% OFF</Text>
                  <Text className="mt-1 text-xs text-muted">Offer ID #{dialog.offer.id}</Text>
                </View>
                <View className="mt-4 rounded-xl border border-border p-4">
                  <Text className="text-[10px] font-bold uppercase text-muted">Description</Text>
                  <Text className="mt-2 text-sm leading-6 text-text">{dialog.offer.description || 'No description provided.'}</Text>
                </View>
                <Pressable onPress={() => openForm(dialog.offer)} className="mt-4 h-11 items-center justify-center rounded-xl bg-primary">
                  <Text className="text-sm font-bold text-surface">Edit Offer</Text>
                </Pressable>
              </ScrollView>
            ) : (
              <>
                <ScrollView className="px-5" contentContainerClassName="pb-4" keyboardShouldPersistTaps="handled">
                  <View className="mb-4 flex-row items-center justify-between rounded-xl border border-primary/20 bg-primary/5 px-4 py-3">
                    <Text className="text-xs font-bold text-text">Show on Website Header</Text>
                    <Switch value={form.show_in_header} onValueChange={(value) => setForm((current) => ({ ...current, show_in_header: value }))} trackColor={{ false: colors.border, true: colors.primary }} />
                  </View>
                  <Text className="mb-1.5 text-xs font-bold text-text">Offer title *</Text>
                  <TextInput value={form.title} onChangeText={(title) => setForm((current) => ({ ...current, title }))} placeholder="e.g. Mega Shopping Festival" placeholderTextColor={colors.muted} className="h-12 rounded-xl border border-border px-4 text-sm text-text" />
                  <Text className="mb-1.5 mt-4 text-xs font-bold text-text">Discount percentage *</Text>
                  <TextInput value={form.offer_percentage} onChangeText={(offer_percentage) => setForm((current) => ({ ...current, offer_percentage }))} keyboardType="decimal-pad" placeholder="10" placeholderTextColor={colors.muted} className="h-12 rounded-xl border border-border px-4 text-sm text-text" />
                  <Text className="mb-1.5 mt-4 text-xs font-bold text-text">Offer icon</Text>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                    {Object.keys(ICON_OPTIONS).map((name) => {
                      const Icon = ICON_OPTIONS[name];
                      const selected = form.icon === name;
                      return (
                        <Pressable key={name} onPress={() => setForm((current) => ({ ...current, icon: name }))} className={`mr-2 h-12 w-12 items-center justify-center rounded-xl border ${selected ? 'border-primary bg-primary' : 'border-border bg-surface'}`}>
                          <Icon color={selected ? colors.surface : colors.primary} size={18} />
                        </Pressable>
                      );
                    })}
                  </ScrollView>
                  <Text className="mb-1.5 mt-4 text-xs font-bold text-text">Description</Text>
                  <TextInput value={form.description} onChangeText={(description) => setForm((current) => ({ ...current, description }))} maxLength={5000} multiline textAlignVertical="top" placeholder="Explain what makes this offer special..." placeholderTextColor={colors.muted} className="min-h-24 rounded-xl border border-border px-4 py-3 text-sm text-text" />
                  <View className="mt-4 flex-row gap-2">
                    {['active', 'inactive'].map((status) => (
                      <Pressable key={status} onPress={() => setForm((current) => ({ ...current, status }))} className={`h-11 flex-1 items-center justify-center rounded-xl border ${form.status === status ? 'border-primary bg-primary' : 'border-border bg-surface'}`}>
                        <Text className={`text-xs font-bold ${form.status === status ? 'text-surface' : 'text-muted'}`}>{status === 'active' ? 'Active' : 'Inactive'}</Text>
                      </Pressable>
                    ))}
                  </View>
                </ScrollView>
                <View className="flex-row justify-end gap-2 border-t border-border px-5 py-4">
                  <Pressable disabled={saving} onPress={() => setDialog(null)} className="h-11 justify-center rounded-xl border border-border px-4">
                    <Text className="text-sm font-bold text-text">Cancel</Text>
                  </Pressable>
                  <Pressable disabled={saving} onPress={saveOffer} className="h-11 justify-center rounded-xl bg-primary px-5">
                    <Text className="text-sm font-bold text-surface">{saving ? 'Saving...' : dialog?.mode === 'edit' ? 'Save Changes' : 'Create Offer'}</Text>
                  </Pressable>
                </View>
              </>
            )}
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  fabContainer: {
    position: 'absolute',
    right: 20,
    zIndex: 30,
    width: 58,
    height: 58,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fabPulse: {
    position: 'absolute',
    width: 58,
    height: 58,
    borderRadius: 29,
    borderWidth: 3,
    borderColor: '#D4A017',
  },
  fab: {
    width: 58,
    height: 58,
    borderRadius: 29,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
    elevation: 8,
  },
  fabText: {
    color: colors.surface,
    fontSize: 34,
    lineHeight: 38,
    fontWeight: '300',
  },
});
