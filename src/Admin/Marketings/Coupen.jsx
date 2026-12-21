import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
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
import PencilIcon from 'lucide-react-native/icons/square-pen';
import PlusIcon from 'lucide-react-native/icons/plus';
import RefreshIcon from 'lucide-react-native/icons/refresh-cw';
import SearchIcon from 'lucide-react-native/icons/search';
import TagIcon from 'lucide-react-native/icons/tag';
import TrashIcon from 'lucide-react-native/icons/trash-2';
import XIcon from 'lucide-react-native/icons/x';
import api from '../../api';
import { colors } from '../../theme/colors';

const EMPTY_COUPON = {
  code: '',
  name: '',
  description: '',
  discount_type: 'percentage',
  discount_value: '',
  min_order_value: '0',
  start_date: '',
  expiry_date: '',
  usage_limit_global: '',
  usage_limit_per_customer: '1',
  status: 'active',
  coupon_scope: 'all',
  applicable_product_ids: [],
  applicable_category_ids: [],
  applicable_subcategory_ids: [],
};

function normalizeIds(value) {
  let ids = value;
  if (typeof ids === 'string') {
    try {
      ids = JSON.parse(ids);
    } catch {
      return [];
    }
  }
  return Array.isArray(ids) ? [...new Set(ids.map(String))] : [];
}

function formatDate(value) {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleString('en-IN');
}

export default function Coupen({ onNavigate, onBack }) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [coupons, setCoupons] = useState([]);
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [optionsLoading, setOptionsLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [modalVisible, setModalVisible] = useState(false);
  const [currentCoupon, setCurrentCoupon] = useState(null);
  const [form, setForm] = useState(EMPTY_COUPON);

  const fetchCoupons = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/coupons');
      setCoupons(Array.isArray(data?.coupons) ? data.coupons : []);
    } catch (error) {
      Alert.alert('Could not load coupons', error?.message || 'Please try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchOptions = useCallback(async () => {
    setOptionsLoading(true);
    try {
      const [productResponse, categoryResponse] = await Promise.all([
        api.get('/products/mine', { params: { page: 1, limit: 100 } }),
        api.get('/categories/manage'),
      ]);
      const productData = productResponse.data;
      const rows = Array.isArray(productData?.products)
        ? productData.products
        : Array.isArray(productData) ? productData : [];
      setProducts(rows
        .filter((product) => Number.isSafeInteger(Number(product.id)) && Number(product.id) > 0)
        .map((product) => ({ value: String(product.id), label: product.name || `Product ${product.id}` })));
      const categoryRows = Array.isArray(categoryResponse.data)
        ? categoryResponse.data
        : categoryResponse.data?.categories || categoryResponse.data?.data || [];
      setCategories(categoryRows
        .map((category) => ({ value: String(category.id ?? category.catId ?? ''), label: category.name || `Category ${category.id ?? category.catId}` }))
        .filter((category) => category.value));
    } catch (error) {
      Alert.alert('Could not load options', error?.message || 'Please try again.');
    } finally {
      setOptionsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCoupons();
    fetchOptions();
  }, [fetchCoupons, fetchOptions]);

  const filteredCoupons = useMemo(() => {
    const query = search.trim().toLowerCase();
    return coupons.filter((coupon) => {
      const matchesSearch = !query || [coupon.code, coupon.name]
        .some((value) => String(value || '').toLowerCase().includes(query));
      return matchesSearch && (statusFilter === 'All' || coupon.status === statusFilter);
    });
  }, [coupons, search, statusFilter]);

  const openModal = (coupon = null) => {
    setCurrentCoupon(coupon);
    setForm(coupon ? {
      ...EMPTY_COUPON,
      ...coupon,
      applicable_product_ids: normalizeIds(coupon.applicable_product_ids),
      applicable_category_ids: normalizeIds(coupon.applicable_category_ids),
      applicable_subcategory_ids: normalizeIds(coupon.applicable_subcategory_ids),
      usage_limit_global: coupon.usage_limit_global != null ? String(coupon.usage_limit_global) : '',
      usage_limit_per_customer: String(coupon.usage_limit_per_customer ?? '1'),
    } : { ...EMPTY_COUPON });
    setModalVisible(true);
  };

  const toggleSelection = (field, id) => {
    setForm((current) => ({
      ...current,
      [field]: (current[field] || []).includes(id)
        ? current[field].filter((selectedId) => selectedId !== id)
        : [...(current[field] || []), id],
    }));
  };

  const saveCoupon = async () => {
    if (!form.code.trim() || !form.name.trim() || !form.discount_value || !form.start_date || !form.expiry_date) {
      Alert.alert('Required fields', 'Enter code, name, discount, start date and expiry date.');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        ...form,
        code: form.code.trim().toUpperCase(),
        name: form.name.trim(),
        discount_value: Number(form.discount_value),
        min_order_value: Number(form.min_order_value || 0),
      };
      if (currentCoupon) await api.put(`/coupons/${currentCoupon.id}`, payload);
      else await api.post('/coupons', payload);
      setModalVisible(false);
      await fetchCoupons();
      Alert.alert(currentCoupon ? 'Coupon updated' : 'Coupon created');
    } catch (error) {
      Alert.alert('Could not save coupon', error?.message || 'Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const deleteCoupon = (coupon) => {
    Alert.alert(`Delete coupon "${coupon.code}"?`, 'This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await api.delete(`/coupons/${coupon.id}`);
            setCoupons((current) => current.filter((item) => item.id !== coupon.id));
          } catch (error) {
            Alert.alert('Could not delete coupon', error?.message || 'Please try again.');
          }
        },
      },
    ]);
  };

  const activeCount = coupons.filter((coupon) => coupon.status === 'active').length;
  const stats = [
    { key: 'All', label: 'Total Coupons', value: coupons.length, sub: 'All discount offers', color: colors.primary, icon: TagIcon, iconBgClass: 'bg-primary', glowClass: 'bg-primary/10', borderClass: 'border-primary/20', pillBgClass: 'bg-primary/10', pillTextClass: 'text-primary' },
    { key: 'active', label: 'Active Coupons', value: activeCount, sub: 'Available to customers', color: colors.success, icon: BadgeCheckIcon, iconBgClass: 'bg-success', glowClass: 'bg-success/10', borderClass: 'border-success/20', pillBgClass: 'bg-success/10', pillTextClass: 'text-success' },
    { key: 'inactive', label: 'Inactive Coupons', value: coupons.length - activeCount, sub: 'Currently unavailable', color: colors.warning, icon: CircleAlertIcon, iconBgClass: 'bg-warning', glowClass: 'bg-warning/10', borderClass: 'border-warning/20', pillBgClass: 'bg-warning/10', pillTextClass: 'text-warning' },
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
                Coupons
              </Text>
              <Text numberOfLines={1} className="mt-0.5 text-xs text-muted">
                {loading
                  ? 'Manage discount codes and offers.'
                  : `${coupons.length} coupons · ${activeCount} active`}
              </Text>
            </View>
          </View>

          <View className="shrink-0 flex-row items-center gap-2">
            <Pressable
              accessibilityLabel="Refresh coupons"
              accessibilityRole="button"
              className="h-10 w-10 items-center justify-center rounded-xl border border-border bg-background active:opacity-75 disabled:opacity-50"
              disabled={loading}
              onPress={fetchCoupons}
            >
              <RefreshIcon color={colors.primary} size={18} />
            </Pressable>
            <Pressable
              accessibilityLabel="Add coupon"
              accessibilityRole="button"
              onPress={() => openModal()}
              className="h-10 flex-row items-center justify-center gap-1.5 rounded-xl bg-primary px-3 active:opacity-80"
            >
              <PlusIcon color={colors.surface} size={16} />
              <Text className="text-xs font-bold text-surface">Add</Text>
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
          {loading ? (
            <View className="min-h-52 items-center justify-center rounded-2xl border border-border bg-surface">
              <ActivityIndicator color={colors.primary} />
              <Text className="mt-3 text-xs font-bold text-muted">Loading coupons...</Text>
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
          <TextInput value={search} onChangeText={setSearch} placeholder="Search coupons..." placeholderTextColor={colors.muted} className="h-12 flex-1 px-3 text-sm text-text" />
        </View>
        <Pressable onPress={() => openModal()} className="h-12 w-12 items-center justify-center rounded-xl bg-primary">
          <PlusIcon color={colors.surface} size={20} />
        </Pressable>
      </View>

      {filteredCoupons.length === 0 ? (
        <View className="mt-4 min-h-52 items-center justify-center rounded-2xl border border-border bg-surface px-6">
          <TagIcon color={colors.muted} size={28} />
          <Text className="mt-3 text-sm font-bold text-primary">No coupons found</Text>
        </View>
      ) : (
        <View className={width >= 700 ? 'mt-4 flex-row flex-wrap gap-3' : 'mt-4 gap-3'}>
          {filteredCoupons.map((coupon) => (
            <View key={coupon.id} className={`${width >= 700 ? 'w-[48%]' : 'w-full'} rounded-2xl border border-border bg-surface p-4`}>
              <View className="flex-row items-start justify-between">
                <View className="flex-1 pr-3">
                  <Text className="text-sm font-bold text-text">{coupon.name}</Text>
                  <Text className="mt-1 text-xs font-black text-primary">{coupon.code}</Text>
                </View>
                <Text className={`rounded-full px-2 py-1 text-[9px] font-bold ${coupon.status === 'active' ? 'bg-success/10 text-success' : 'bg-background text-muted'}`}>{coupon.status}</Text>
              </View>
              <Text className="mt-3 text-lg font-black text-primary-dark">
                {coupon.discount_type === 'percentage' ? `${coupon.discount_value}%` : `₹${coupon.discount_value}`}
              </Text>
              <Text numberOfLines={2} className="mt-1 text-xs leading-5 text-muted">{coupon.description || 'No description provided.'}</Text>
              <Text className="mt-3 text-[10px] text-muted">Valid until {formatDate(coupon.expiry_date)}</Text>
              <View className="mt-3 flex-row justify-end gap-2 border-t border-border pt-3">
                <Pressable onPress={() => openModal(coupon)} className="h-9 flex-row items-center rounded-lg bg-primary px-3">
                  <PencilIcon color={colors.surface} size={13} />
                  <Text className="ml-1.5 text-xs font-bold text-surface">Edit</Text>
                </Pressable>
                <Pressable onPress={() => deleteCoupon(coupon)} className="h-9 w-9 items-center justify-center rounded-lg border border-red-200 bg-red-50">
                  <TrashIcon color={colors.danger} size={14} />
                </Pressable>
              </View>
            </View>
          ))}
        </View>
      )}
            </>
          )}
        </View>
      </ScrollView>

      <Modal visible={modalVisible} transparent animationType="slide" onRequestClose={() => !saving && setModalVisible(false)} statusBarTranslucent>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} className="flex-1 justify-end">
          <Pressable onPress={() => !saving && setModalVisible(false)} className="absolute inset-0 bg-black/50" />
          <View className="rounded-t-[26px] bg-surface" style={{ maxHeight: height - insets.top - 12, marginTop: insets.top + 12, paddingBottom: insets.bottom || 16 }}>
            <View className="mt-2 h-1 w-[38px] self-center rounded-full bg-border" />
            <View className="flex-row items-start justify-between px-5 py-4">
              <View>
                <Text className="text-[10px] font-bold uppercase text-primary">Coupon Management</Text>
                <Text className="mt-1 text-xl font-black text-text">{currentCoupon ? 'Edit Coupon' : 'Create Coupon'}</Text>
              </View>
              <Pressable disabled={saving} onPress={() => setModalVisible(false)} className="h-9 w-9 items-center justify-center rounded-full bg-background">
                <XIcon color={colors.muted} size={18} />
              </Pressable>
            </View>
            <ScrollView className="px-5" contentContainerClassName="pb-4" keyboardShouldPersistTaps="handled">
              {[
                ['code', 'Coupon code *', 'SUMMER50'],
                ['name', 'Coupon name *', 'Summer special sale'],
                ['discount_value', 'Discount value *', '10'],
                ['min_order_value', 'Minimum order value', '0'],
                ['usage_limit_global', 'Global usage limit', 'Unlimited'],
                ['usage_limit_per_customer', 'Usage per customer', '1'],
                ['start_date', 'Start date/time (YYYY-MM-DDTHH:mm)', '2026-01-01T10:00'],
                ['expiry_date', 'Expiry date/time (YYYY-MM-DDTHH:mm)', '2026-01-31T23:59'],
              ].map(([key, label, placeholder]) => (
                <View key={key} className="mb-4">
                  <Text className="mb-1.5 text-xs font-bold text-text">{label}</Text>
                  <TextInput value={String(form[key] ?? '')} onChangeText={(value) => setForm((current) => ({ ...current, [key]: value }))} placeholder={placeholder} placeholderTextColor={colors.muted} keyboardType={['discount_value', 'min_order_value', 'usage_limit_global', 'usage_limit_per_customer'].includes(key) ? 'numeric' : 'default'} autoCapitalize={key === 'code' ? 'characters' : 'sentences'} className="h-12 rounded-xl border border-border px-4 text-sm text-text" />
                </View>
              ))}
              <Text className="mb-1.5 text-xs font-bold text-text">Description</Text>
              <TextInput value={form.description} onChangeText={(description) => setForm((current) => ({ ...current, description }))} multiline textAlignVertical="top" placeholder="Brief description..." placeholderTextColor={colors.muted} className="min-h-20 rounded-xl border border-border px-4 py-3 text-sm text-text" />

              <Text className="mb-1.5 mt-4 text-xs font-bold text-text">Discount type</Text>
              <View className="flex-row gap-2">
                {['percentage', 'fixed'].map((type) => (
                  <Pressable key={type} onPress={() => setForm((current) => ({ ...current, discount_type: type }))} className={`h-11 flex-1 items-center justify-center rounded-xl border ${form.discount_type === type ? 'border-primary bg-primary' : 'border-border bg-surface'}`}>
                    <Text className={`text-xs font-bold ${form.discount_type === type ? 'text-surface' : 'text-muted'}`}>{type === 'percentage' ? 'Percentage' : 'Fixed amount'}</Text>
                  </Pressable>
                ))}
              </View>

              <Text className="mb-1.5 mt-4 text-xs font-bold text-text">Coupon applies to</Text>
              <View className="flex-row flex-wrap gap-2">
                {[
                  ['all', 'All products'],
                  ['first_order_only', 'First order'],
                  ['new_customers_only', 'New customers'],
                  ['specific_products', 'Products'],
                  ['specific_categories', 'Categories'],
                ].map(([value, label]) => (
                  <Pressable key={value} onPress={() => setForm((current) => ({ ...current, coupon_scope: value }))} className={`rounded-lg border px-3 py-2 ${form.coupon_scope === value ? 'border-primary bg-primary' : 'border-border bg-surface'}`}>
                    <Text className={`text-[10px] font-bold ${form.coupon_scope === value ? 'text-surface' : 'text-muted'}`}>{label}</Text>
                  </Pressable>
                ))}
              </View>

              {form.coupon_scope === 'specific_products' ? (
                <View className="mt-4 rounded-xl border border-border p-3">
                  <Text className="mb-2 text-xs font-bold text-text">Select products</Text>
                  {optionsLoading ? <ActivityIndicator color={colors.primary} /> : products.map((product) => (
                    <Pressable key={product.value} onPress={() => toggleSelection('applicable_product_ids', product.value)} className="mb-2 h-10 justify-center rounded-lg bg-background px-3">
                      <Text className={`text-xs ${form.applicable_product_ids.includes(product.value) ? 'font-bold text-primary' : 'text-muted'}`}>{form.applicable_product_ids.includes(product.value) ? '✓ ' : ''}{product.label}</Text>
                    </Pressable>
                  ))}
                </View>
              ) : null}

              {form.coupon_scope === 'specific_categories' ? (
                <View className="mt-4 rounded-xl border border-border p-3">
                  <Text className="mb-2 text-xs font-bold text-text">Select categories</Text>
                  {optionsLoading ? <ActivityIndicator color={colors.primary} /> : categories.map((category) => (
                    <Pressable key={category.value} onPress={() => toggleSelection('applicable_category_ids', category.value)} className="mb-2 h-10 justify-center rounded-lg bg-background px-3">
                      <Text className={`text-xs ${form.applicable_category_ids.includes(category.value) ? 'font-bold text-primary' : 'text-muted'}`}>{form.applicable_category_ids.includes(category.value) ? '✓ ' : ''}{category.label}</Text>
                    </Pressable>
                  ))}
                </View>
              ) : null}

              <Text className="mb-1.5 mt-4 text-xs font-bold text-text">Status</Text>
              <View className="flex-row gap-2">
                {['active', 'inactive'].map((status) => (
                  <Pressable key={status} onPress={() => setForm((current) => ({ ...current, status }))} className={`h-11 flex-1 items-center justify-center rounded-xl border ${form.status === status ? 'border-primary bg-primary' : 'border-border bg-surface'}`}>
                    <Text className={`text-xs font-bold ${form.status === status ? 'text-surface' : 'text-muted'}`}>{status === 'active' ? 'Active' : 'Inactive'}</Text>
                  </Pressable>
                ))}
              </View>
            </ScrollView>
            <View className="flex-row justify-end gap-2 border-t border-border px-5 py-4">
              <Pressable disabled={saving} onPress={() => setModalVisible(false)} className="h-11 justify-center rounded-xl border border-border px-4">
                <Text className="text-sm font-bold text-text">Cancel</Text>
              </Pressable>
              <Pressable disabled={saving} onPress={saveCoupon} className="h-11 justify-center rounded-xl bg-primary px-5">
                <Text className="text-sm font-bold text-surface">{saving ? 'Saving...' : currentCoupon ? 'Save Changes' : 'Create Coupon'}</Text>
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}
