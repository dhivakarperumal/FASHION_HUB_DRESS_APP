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
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import ArrowLeftIcon from 'lucide-react-native/icons/arrow-left';
import EyeIcon from 'lucide-react-native/icons/eye';
import FileTextIcon from 'lucide-react-native/icons/file-text';
import GridIcon from 'lucide-react-native/icons/grid-2x2';
import ListIcon from 'lucide-react-native/icons/list';
import PencilIcon from 'lucide-react-native/icons/square-pen';
import PlusIcon from 'lucide-react-native/icons/plus';
import RefreshIcon from 'lucide-react-native/icons/refresh-cw';
import SearchIcon from 'lucide-react-native/icons/search';
import ShoppingBagIcon from 'lucide-react-native/icons/shopping-bag';
import TrashIcon from 'lucide-react-native/icons/trash-2';
import UsersIcon from 'lucide-react-native/icons/users-round';
import XIcon from 'lucide-react-native/icons/x';
import api from '../../api';
import { colors } from '../../theme/colors';

const CATEGORIES = [
  {
    key: 'users',
    label: 'Registered Users',
    sub: 'App sign-ups',
    icon: UsersIcon,
    iconBgClass: 'bg-success',
    glowClass: 'bg-success/10',
    borderClass: 'border-success/20',
    activeBorderClass: 'border-2 border-success',
    pillBgClass: 'bg-success/10',
    pillTextClass: 'text-success',
    dotClass: 'bg-success',
  },
  {
    key: 'orders',
    label: 'Order Customers',
    sub: 'Order bookings',
    icon: ShoppingBagIcon,
    iconBgClass: 'bg-info',
    glowClass: 'bg-info/10',
    borderClass: 'border-info/20',
    activeBorderClass: 'border-2 border-info',
    pillBgClass: 'bg-info/10',
    pillTextClass: 'text-info',
    dotClass: 'bg-info',
  },
  {
    key: 'bills',
    label: 'Billing Customers',
    sub: 'Billing records',
    icon: FileTextIcon,
    iconBgClass: 'bg-warning',
    glowClass: 'bg-warning/10',
    borderClass: 'border-warning/20',
    activeBorderClass: 'border-2 border-warning',
    pillBgClass: 'bg-warning/10',
    pillTextClass: 'text-warning',
    dotClass: 'bg-warning',
  },
];

function getRecords(data) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.users)) return data.users;
  if (Array.isArray(data?.data)) return data.data;
  return [];
}

function parseObject(value) {
  if (!value) return {};
  if (typeof value === 'object') return value;
  try {
    return JSON.parse(value);
  } catch {
    return {};
  }
}

function parseCustomers(value) {
  if (!value) return [];
  if (Array.isArray(value)) return value;
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function formatDate(value) {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleDateString('en-IN');
}

function normalizeUsers(data) {
  return getRecords(data).map((user) => ({
    id: `user-${user.id ?? user.user_id}`,
    userId: user.id ?? user.user_id,
    name: user.name || user.username || 'Customer',
    phone: user.phone || '',
    email: user.email || '',
    record: `User #${user.id ?? user.user_id ?? '—'}`,
    status: String(user.status || 'Active').toLowerCase() === 'inactive' ? 'Inactive' : 'Active',
    date: user.created_at,
    role: user.role || 'user',
    username: user.username || '',
  }));
}

function normalizeOrders(data) {
  return getRecords(data).map((order) => {
    const customer = parseObject(order.customer);
    const total = Number(order.total_amount) || 0;
    const paid = Number(order.paid_amount) || Number(order.advance_amount) || 0;
    const status = order.order_status === 'Bill Completed'
      ? 'Completed'
      : order.order_status || 'Order Placed';
    return {
      id: `order-${order.id}`,
      name: customer.name || 'Customer',
      phone: customer.phone || '',
      email: customer.email || '',
      record: order.order_no || `Order #${order.id ?? '—'}`,
      status,
      totalAmount: total,
      paidAmount: paid,
      balanceDue: Math.max(0, total - paid),
      date: order.created_at,
    };
  });
}

function normalizeBills(data) {
  return getRecords(data).flatMap((bill) => {
    const customers = parseCustomers(bill.customers);
    const billCustomers = customers.length ? customers : [{ name: 'Guest Customer' }];
    const total = Math.max(0, Number(bill.total_amount) || 0);
    const paid = Math.max(0, Math.min(Number(bill.paid_amount) || 0, total));
    const status = bill.payment_status || (total - paid <= 0 ? 'Paid' : paid > 0 ? 'Partially Paid' : 'Unpaid');
    return billCustomers.map((customer, index) => ({
      id: `bill-${bill.id ?? bill.invoice_no ?? 'bill'}-${index}`,
      name: customer.name || 'Customer',
      phone: customer.phone || '',
      email: customer.email || '',
      record: bill.invoice_no || `Bill #${bill.id ?? '—'}`,
      status,
      totalAmount: total,
      paidAmount: paid,
      balanceDue: Math.max(0, total - paid),
      date: bill.created_at,
    }));
  });
}

function uniqueCustomerKey(customer) {
  const phone = String(customer.phone || '').replace(/\D/g, '').replace(/^91/, '').replace(/^0/, '');
  const email = String(customer.email || '').trim().toLowerCase();
  return phone ? `phone:${phone}` : email ? `email:${email}` : `name:${customer.name}:${customer.record}`;
}

export default function Customer({ onNavigate, onBack }) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [lists, setLists] = useState({ users: [], orders: [], bills: [] });
  const [loading, setLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState('all');
  const [search, setSearch] = useState('');
  const [viewMode, setViewMode] = useState('cards');
  const [statusFilter, setStatusFilter] = useState('all');
  const [viewingCustomer, setViewingCustomer] = useState(null);
  const [formVisible, setFormVisible] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    username: '',
    name: '',
    email: '',
    phone: '',
    password: '',
    role: 'user',
    status: 'Active',
  });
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

  const loadCustomers = useCallback(async () => {
    setLoading(true);
    try {
      const [usersResult, ordersResult, billsResult] = await Promise.allSettled([
        api.get('/auth/users', { params: { excludeLoanCustomers: true, includeCurrentAdmin: true } }),
        api.get('/tack-orders'),
        api.get('/billings'),
      ]);
      setLists({
        users: usersResult.status === 'fulfilled' ? normalizeUsers(usersResult.value.data) : [],
        orders: ordersResult.status === 'fulfilled' ? normalizeOrders(ordersResult.value.data) : [],
        bills: billsResult.status === 'fulfilled' ? normalizeBills(billsResult.value.data) : [],
      });
      const failed = [usersResult, ordersResult, billsResult].find((result) => result.status === 'rejected');
      if (failed) Alert.alert('Some customer data could not load', failed.reason?.message || 'Please try again.');
    } catch (error) {
      Alert.alert('Could not load customers', error?.message || 'Please try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCustomers();
  }, [loadCustomers]);

  const customers = useMemo(() => {
    const groups = new Map();
    Object.entries(lists).forEach(([source, records]) => {
      records.forEach((record) => {
        const key = uniqueCustomerKey(record);
        const existing = groups.get(key) || { id: key, name: '', phone: '', email: '', date: '', sources: {} };
        existing.name ||= record.name;
        existing.phone ||= record.phone;
        existing.email ||= record.email;
        if (record.date && (!existing.date || new Date(record.date) > new Date(existing.date))) {
          existing.date = record.date;
        }
        existing.sources[source] = [...(existing.sources[source] || []), record];
        groups.set(key, existing);
      });
    });
    return [...groups.values()];
  }, [lists]);

  const statusOptions = useMemo(() => [...new Set(
    customers.flatMap((customer) => Object.values(customer.sources)
      .flatMap((records) => records.map((record) => record.status).filter(Boolean))),
  )].sort(), [customers]);

  const filteredCustomers = useMemo(() => {
    const query = search.trim().toLowerCase();
    return customers.filter((customer) => {
      const matchesCategory = activeCategory === 'all' || customer.sources[activeCategory];
      const statuses = Object.values(customer.sources).flatMap((records) => records.map((record) => record.status));
      const matchesStatus = statusFilter === 'all' || statuses.includes(statusFilter);
      const matchesSearch = !query || [customer.name, customer.phone, customer.email]
        .some((value) => String(value || '').toLowerCase().includes(query));
      return matchesCategory && matchesStatus && matchesSearch;
    });
  }, [activeCategory, customers, search, statusFilter]);

  const countFor = (key) => key === 'all'
    ? customers.length
    : customers.filter((customer) => customer.sources[key]).length;

  const openAdd = () => {
    setEditingUser(null);
    setForm({ username: '', name: '', email: '', phone: '', password: '', role: 'user', status: 'Active' });
    setFormVisible(true);
  };

  const openEdit = (customer) => {
    const userRecord = customer.sources.users?.[0];
    if (!userRecord) return;
    setViewingCustomer(null);
    setEditingUser(userRecord);
    setForm({
      username: userRecord.username || userRecord.name,
      name: userRecord.name || '',
      email: userRecord.email || '',
      phone: userRecord.phone || '',
      password: '',
      role: userRecord.role || 'user',
      status: userRecord.status || 'Active',
    });
    setFormVisible(true);
  };

  const saveUser = async () => {
    const username = form.username.trim();
    const email = form.email.trim();
    if (username.length < 2 || !email || (editingUser ? false : form.password.length < 8)) {
      Alert.alert('Check required fields', editingUser
        ? 'Enter a username and valid email address.'
        : 'Enter a username, email, and password with at least 8 characters.');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        username,
        name: form.name.trim() || username,
        email,
        phone: form.phone.trim(),
        role: form.role,
        ...(editingUser
          ? { status: form.status.toLowerCase() }
          : { password: form.password }),
      };
      if (editingUser) await api.put(`/auth/users/${editingUser.userId}`, payload);
      else await api.post('/auth/users', payload);
      setFormVisible(false);
      await loadCustomers(true);
      Alert.alert(editingUser ? 'User updated' : 'User added');
    } catch (error) {
      Alert.alert('Could not save user', error?.message || 'Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const deleteUser = (customer) => {
    const userRecord = customer.sources.users?.[0];
    if (!userRecord) return;
    Alert.alert(
      'Delete user',
      `Delete ${customer.name} permanently?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await api.delete(`/auth/users/${userRecord.userId}`);
              setViewingCustomer(null);
              await loadCustomers(true);
              Alert.alert('User deleted');
            } catch (error) {
              Alert.alert('Could not delete user', error?.message || 'Please try again.');
            }
          },
        },
      ],
    );
  };

  const summaryWidthClass = width >= 980 ? 'w-[23.8%]' : 'w-[48.5%]';
  const categories = [
    {
      key: 'all',
      label: 'All Customers',
      sub: 'All combined',
      icon: UsersIcon,
      iconBgClass: 'bg-primary',
      glowClass: 'bg-primary/10',
      borderClass: 'border-primary/20',
      activeBorderClass: 'border-2 border-primary',
      pillBgClass: 'bg-primary/10',
      pillTextClass: 'text-primary',
      dotClass: 'bg-primary',
    },
    ...CATEGORIES,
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
                Customers
              </Text>
              <Text numberOfLines={1} className="mt-0.5 text-xs text-muted">
                {loading
                  ? 'Manage your customer list.'
                  : `${customers.length} customers · Users, orders & billing`}
              </Text>
            </View>
          </View>

          <Pressable
            accessibilityLabel="Refresh customers"
            accessibilityRole="button"
            className="h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-border bg-background active:opacity-75 disabled:opacity-50"
            disabled={loading}
            onPress={loadCustomers}
          >
            <RefreshIcon color={colors.primary} size={18} />
          </Pressable>
        </View>
      </View>

      <ScrollView
        className="flex-1"
        contentContainerClassName="pb-28 pt-5"
        showsVerticalScrollIndicator={false}
      >
        <View className="w-full max-w-[1080px] self-center px-4">
          <View className="flex-row flex-wrap justify-between gap-y-3">
        {categories.map((category) => {
          const Icon = category.icon;
          const selected = activeCategory === category.key;
          return (
            <Pressable
              key={category.key}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              onPress={() => setActiveCategory(category.key)}
              className={`relative min-h-[144px] justify-between overflow-hidden rounded-[22px] bg-surface p-3.5 shadow-sm active:scale-[0.98] active:opacity-85 ${summaryWidthClass} ${
                selected ? category.activeBorderClass : `border ${category.borderClass}`
              }`}
            >
              <View
                pointerEvents="none"
                className={`absolute -right-7 -top-7 h-24 w-24 rounded-full ${category.glowClass}`}
              />
              <View
                pointerEvents="none"
                className={`absolute -bottom-8 -right-4 h-16 w-16 rounded-full opacity-60 ${category.glowClass}`}
              />

              <View className="z-10 flex-row items-center justify-between">
                <View
                  className={`h-11 w-11 items-center justify-center rounded-2xl shadow-sm ${category.iconBgClass}`}
                >
                  <Icon color={colors.surface} size={20} strokeWidth={2.2} />
                </View>
                {selected ? (
                  <View className={`rounded-full px-2 py-0.5 ${category.pillBgClass}`}>
                    <Text className={`text-[9px] font-extrabold uppercase tracking-[0.4px] ${category.pillTextClass}`}>
                      Active
                    </Text>
                  </View>
                ) : null}
              </View>

              <View className="z-10 mt-3.5">
                <Text
                  numberOfLines={1}
                  className="text-[11px] font-bold uppercase tracking-[0.4px] text-muted"
                >
                  {category.label}
                </Text>
                <Text
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.75}
                  className="mt-1 text-[24px] font-black tracking-tight text-primary-dark"
                >
                  {countFor(category.key)}
                </Text>
              </View>

              <View
                className={`z-10 mt-2.5 max-w-full flex-row items-center gap-1.5 self-start rounded-full px-2.5 py-1 ${category.pillBgClass}`}
              >
                <View className={`h-1.5 w-1.5 shrink-0 rounded-full ${category.dotClass}`} />
                <Text
                  numberOfLines={1}
                  className={`shrink text-[10px] font-bold ${category.pillTextClass}`}
                >
                  {category.sub}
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
            placeholder="Search customers..."
            placeholderTextColor={colors.muted}
            className="h-12 flex-1 px-3 text-sm text-text"
          />
        </View>
        <Pressable onPress={() => setViewMode((current) => current === 'cards' ? 'list' : 'cards')} className="h-12 w-12 items-center justify-center rounded-xl border border-border bg-surface">
          {viewMode === 'cards'
            ? <GridIcon color={colors.primary} size={18} />
            : <ListIcon color={colors.primary} size={18} />}
        </Pressable>
        <Pressable onPress={openAdd} className="h-12 w-12 items-center justify-center rounded-xl bg-primary">
          <PlusIcon color={colors.surface} size={20} />
        </Pressable>
      </View>

      {statusOptions.length > 0 ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mt-3">
          {['all', ...statusOptions].map((status) => (
            <Pressable
              key={status}
              onPress={() => setStatusFilter(status)}
              className={`mr-2 rounded-full border px-3 py-2 ${statusFilter === status ? 'border-primary bg-primary' : 'border-border bg-surface'}`}
            >
              <Text className={`text-xs font-bold ${statusFilter === status ? 'text-surface' : 'text-muted'}`}>
                {status === 'all' ? 'All Statuses' : status}
              </Text>
            </Pressable>
          ))}
        </ScrollView>
      ) : null}

      {loading ? (
        <View className="mt-4 min-h-52 items-center justify-center rounded-2xl border border-border bg-surface">
          <ActivityIndicator color={colors.primary} />
        </View>
      ) : filteredCustomers.length === 0 ? (
        <View className="mt-4 min-h-52 items-center justify-center rounded-2xl border border-border bg-surface px-6">
          <UsersIcon color={colors.muted} size={28} />
          <Text className="mt-3 text-sm font-bold text-primary">No customers found</Text>
          <Text className="mt-1 text-xs text-muted">Try another search or status filter.</Text>
        </View>
      ) : (
        <View className={viewMode === 'cards' && width >= 700 ? 'mt-4 flex-row flex-wrap gap-3' : 'mt-4 gap-3'}>
          {filteredCustomers.map((customer) => {
            const statuses = [...new Set(Object.values(customer.sources)
              .flatMap((records) => records.map((record) => record.status).filter(Boolean)))];
            return (
              <Pressable
                key={customer.id}
                onPress={() => setViewingCustomer(customer)}
                className={`${viewMode === 'cards' && width >= 700 ? 'w-[48%]' : 'w-full'} rounded-2xl border border-border bg-surface p-4 active:opacity-75`}
              >
                <View className="flex-row items-start justify-between">
                  <View className="flex-1 pr-3">
                    <Text className="text-sm font-bold text-text">{customer.name}</Text>
                    <Text className="mt-1 text-xs text-muted">{customer.email || customer.phone || 'No contact details'}</Text>
                  </View>
                  <View className="h-9 w-9 items-center justify-center rounded-xl bg-background">
                    <EyeIcon color={colors.primary} size={16} />
                  </View>
                </View>
                {statuses.length > 0 ? (
                  <View className="mt-3 flex-row flex-wrap gap-1.5">
                    {statuses.map((status) => (
                      <Text key={status} className="rounded-full bg-background px-2.5 py-1 text-[10px] font-bold text-primary">
                        {status}
                      </Text>
                    ))}
                  </View>
                ) : null}
                <View className="mt-3 border-t border-border pt-3">
                  <Text className="text-[11px] text-muted">Latest activity: {formatDate(customer.date)}</Text>
                  {customer.sources.users ? (
                    <View className="mt-3 flex-row justify-end gap-2">
                      <Pressable onPress={() => openEdit(customer)} className="h-9 flex-row items-center rounded-lg bg-primary px-3">
                        <PencilIcon color={colors.surface} size={13} />
                        <Text className="ml-1.5 text-xs font-bold text-surface">Edit</Text>
                      </Pressable>
                      <Pressable onPress={() => deleteUser(customer)} className="h-9 w-9 items-center justify-center rounded-lg border border-red-200 bg-red-50">
                        <TrashIcon color={colors.danger} size={14} />
                      </Pressable>
                    </View>
                  ) : null}
                </View>
              </Pressable>
            );
          })}
        </View>
      )}
        </View>
      </ScrollView>

      <View
        pointerEvents="box-none"
        style={{
          position: 'absolute',
          right: 20,
          bottom: Math.max(insets.bottom, 8) + 78,
          zIndex: 30,
          width: 58,
          height: 58,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Animated.View
          pointerEvents="none"
          style={{
            position: 'absolute',
            width: 58,
            height: 58,
            borderRadius: 29,
            borderWidth: 3,
            borderColor: '#D4A017',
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
          }}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Add customer"
          onPress={openAdd}
          style={{
            width: 58,
            height: 58,
            borderRadius: 29,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: colors.primary,
            elevation: 8,
          }}
        >
          <Text style={{ color: colors.surface, fontSize: 34, lineHeight: 38, fontWeight: '300' }}>+</Text>
        </Pressable>
      </View>

      <Modal visible={Boolean(viewingCustomer)} transparent animationType="slide" onRequestClose={() => setViewingCustomer(null)} statusBarTranslucent>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} className="flex-1 justify-end">
          <Pressable onPress={() => setViewingCustomer(null)} className="absolute inset-0 bg-black/50" />
          {viewingCustomer ? (
            <View className="rounded-t-[26px] bg-surface pb-[max(16px,env(safe-area-inset-bottom))]" style={{ maxHeight: height - insets.top - 12, marginTop: insets.top + 12, paddingBottom: insets.bottom || 16 }}>
              <View className="mt-2 h-1 w-[38px] self-center rounded-full bg-border" />
              <View className="flex-row items-start justify-between px-5 py-4">
                <View className="flex-1 pr-3">
                  <Text className="text-[10px] font-bold uppercase tracking-wider text-primary">Customer Profile</Text>
                  <Text className="mt-1 text-xl font-black text-text">{viewingCustomer.name}</Text>
                </View>
                <Pressable onPress={() => setViewingCustomer(null)} className="h-9 w-9 items-center justify-center rounded-full bg-background">
                  <XIcon color={colors.muted} size={18} />
                </Pressable>
              </View>
              <ScrollView className="px-5" showsVerticalScrollIndicator={false}>
                {[
                  ['Name', viewingCustomer.name],
                  ['Phone', viewingCustomer.phone || 'Not provided'],
                  ['Email', viewingCustomer.email || 'Not provided'],
                  ['Latest activity', formatDate(viewingCustomer.date)],
                ].map(([label, value]) => (
                  <View key={label} className="mb-3 rounded-xl border border-border bg-background p-3">
                    <Text className="text-[10px] font-bold uppercase tracking-wider text-muted">{label}</Text>
                    <Text className="mt-1 text-sm font-semibold text-text">{value}</Text>
                  </View>
                ))}
              </ScrollView>
              <View className="flex-row justify-end gap-2 border-t border-border px-5 pt-4">
                {viewingCustomer.sources.users ? (
                  <Pressable onPress={() => openEdit(viewingCustomer)} className="h-11 flex-row items-center rounded-xl bg-primary px-4">
                    <PencilIcon color={colors.surface} size={15} />
                    <Text className="ml-2 text-sm font-bold text-surface">Edit User</Text>
                  </Pressable>
                ) : null}
                <Pressable onPress={() => setViewingCustomer(null)} className="h-11 justify-center rounded-xl border border-border px-4">
                  <Text className="text-sm font-bold text-text">Close</Text>
                </Pressable>
              </View>
            </View>
          ) : null}
        </KeyboardAvoidingView>
      </Modal>

      <Modal visible={formVisible} transparent animationType="slide" onRequestClose={() => !saving && setFormVisible(false)} statusBarTranslucent>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} className="flex-1 justify-end">
          <Pressable onPress={() => !saving && setFormVisible(false)} className="absolute inset-0 bg-black/50" />
          <View className="rounded-t-[26px] bg-surface" style={{ maxHeight: height - insets.top - 12, marginTop: insets.top + 12, paddingBottom: insets.bottom || 16 }}>
            <View className="mt-2 h-1 w-[38px] self-center rounded-full bg-border" />
            <View className="flex-row items-start justify-between px-5 py-4">
              <View className="flex-1 pr-3">
                <Text className="text-[10px] font-bold uppercase tracking-wider text-primary">User Management</Text>
                <Text className="mt-1 text-xl font-black text-text">{editingUser ? 'Edit User' : 'Add User'}</Text>
              </View>
              <Pressable disabled={saving} onPress={() => setFormVisible(false)} className="h-9 w-9 items-center justify-center rounded-full bg-background">
                <XIcon color={colors.muted} size={18} />
              </Pressable>
            </View>
            <ScrollView className="px-5" contentContainerClassName="pb-4" keyboardShouldPersistTaps="handled">
              {[
                ['username', 'Username *', 'e.g. ananya_sharma'],
                ['name', 'Full Name', 'e.g. Ananya Sharma'],
                ['email', 'Email Address *', 'name@example.com'],
                ['phone', 'Phone Number', 'e.g. 9876543210'],
              ].map(([key, label, placeholder]) => (
                <View key={key} className="mb-4">
                  <Text className="mb-1.5 text-xs font-bold text-text">{label}</Text>
                  <TextInput
                    value={form[key]}
                    onChangeText={(value) => setForm((current) => ({ ...current, [key]: value }))}
                    placeholder={placeholder}
                    placeholderTextColor={colors.muted}
                    keyboardType={key === 'email' ? 'email-address' : key === 'phone' ? 'phone-pad' : 'default'}
                    autoCapitalize={key === 'email' ? 'none' : 'words'}
                    className="h-12 rounded-xl border border-border bg-background px-4 text-sm text-text"
                  />
                </View>
              ))}
              {editingUser ? (
                <View className="mb-4 flex-row gap-2">
                  {['Active', 'Inactive'].map((status) => (
                    <Pressable key={status} onPress={() => setForm((current) => ({ ...current, status }))} className={`h-11 flex-1 items-center justify-center rounded-xl border ${form.status === status ? 'border-primary bg-primary' : 'border-border bg-surface'}`}>
                      <Text className={`text-xs font-bold ${form.status === status ? 'text-surface' : 'text-muted'}`}>{status}</Text>
                    </Pressable>
                  ))}
                </View>
              ) : (
                <View className="mb-4">
                  <Text className="mb-1.5 text-xs font-bold text-text">Password *</Text>
                  <TextInput
                    value={form.password}
                    onChangeText={(password) => setForm((current) => ({ ...current, password }))}
                    placeholder="Minimum 8 characters"
                    placeholderTextColor={colors.muted}
                    secureTextEntry
                    className="h-12 rounded-xl border border-border bg-background px-4 text-sm text-text"
                  />
                </View>
              )}
            </ScrollView>
            <View className="flex-row justify-end gap-2 border-t border-border px-5 py-4">
              <Pressable disabled={saving} onPress={() => setFormVisible(false)} className="h-11 justify-center rounded-xl border border-border px-4">
                <Text className="text-sm font-bold text-text">Cancel</Text>
              </Pressable>
              <Pressable disabled={saving} onPress={saveUser} className="h-11 justify-center rounded-xl bg-primary px-5">
                <Text className="text-sm font-bold text-surface">{saving ? 'Saving...' : editingUser ? 'Save Changes' : 'Add User'}</Text>
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}
