import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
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
import CalendarDaysIcon from 'lucide-react-native/icons/calendar-days';
import ChevronRightIcon from 'lucide-react-native/icons/chevron-right';
import ClipboardListIcon from 'lucide-react-native/icons/clipboard-list';
import GridIcon from 'lucide-react-native/icons/grid-2x2';
import ListIcon from 'lucide-react-native/icons/list';
import ReceiptTextIcon from 'lucide-react-native/icons/receipt-text';
import RefreshIcon from 'lucide-react-native/icons/refresh-cw';
import ShoppingBagIcon from 'lucide-react-native/icons/shopping-bag';
import XIcon from 'lucide-react-native/icons/x';
import GlobalSearchFilter from '../Components/GlobalSearchFilter/GlobalSearchFilter';
import { SkeletonList } from '../../Components/Skeleton';
import api from '../../api';
import { colors } from '../../theme/colors';

const STATUS_FLOW = {
  'Order Placed': ['Confirmed', 'Processing', 'Cancelled'],
  Pending: ['Confirmed', 'Processing', 'Cancelled'],
  New: ['Confirmed', 'Processing', 'Cancelled'],
  Confirmed: ['Processing', 'Packed', 'Cancelled'],
  Processing: ['Packed', 'Shipped', 'Cancelled'],
  Packed: ['Shipped', 'Cancelled'],
  Shipped: ['Delivered', 'Cancelled'],
};

const CANCELLATION_REASONS = [
  'Customer Request',
  'Out of Stock',
  'Payment Failed',
  'Incorrect Address',
  'Duplicate Order',
  'Other',
];

function formatCurrency(value) {
  const amount = Number(value);
  return `₹${(Number.isFinite(amount) ? amount : 0).toLocaleString('en-IN', {
    maximumFractionDigits: 0,
  })}`;
}

function formatDate(value) {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? '—'
    : date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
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

function getRecords(data) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.orders)) return data.orders;
  if (Array.isArray(data?.data)) return data.data;
  return [];
}

function normalizeOrder(order) {
  const customer = parseObject(order.customer);
  const total = Math.max(0, Number(order.total_amount) || 0);
  const paid = Math.max(0, Number(order.paid_amount) || Number(order.advance_amount) || 0);
  return {
    raw: order,
    id: order.id,
    orderNo: order.order_no || order.orderNumber || order.id,
    customerName: order.customer_name || customer.name || 'Guest Customer',
    customerPhone: customer.phone || order.customer_phone || '',
    customerEmail: customer.email || order.customer_email || '',
    orderType: order.order_type || 'Dress order',
    status: order.order_status || order.status || 'Order Placed',
    paymentStatus: order.payment_status || (total > 0 && paid >= total ? 'Paid' : paid > 0 ? 'Partially Paid' : 'Unpaid'),
    paymentMethod: order.payment_method || '—',
    totalAmount: total,
    paidAmount: paid,
    balanceDue: Math.max(0, total - paid),
    createdAt: order.created_at || order.createdAt,
    courierName: order.courier_name || '',
    courierNumber: order.courier_number || '',
  };
}

function statusClasses(status) {
  const value = String(status).toLowerCase();
  if (value.includes('cancel')) return 'border-danger/30 bg-danger/10 text-danger';
  if (value.includes('deliver') || value.includes('complete')) return 'border-success/30 bg-success/10 text-success';
  if (value.includes('ship') || value.includes('pack') || value.includes('process') || value.includes('confirm')) {
    return 'border-info/30 bg-info/10 text-info';
  }
  return 'border-warning/30 bg-warning/10 text-warning';
}

function paymentStatusClasses(status) {
  const value = String(status).toLowerCase();
  if (value === 'paid') return 'border-success/20 bg-success/10 text-success';
  if (value.includes('partial')) return 'border-warning/20 bg-warning/10 text-warning';
  return 'border-danger/20 bg-danger/10 text-danger';
}

export default function Order({ onViewOrder, refreshRequest = 0, onRefreshComplete }) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [paymentFilter, setPaymentFilter] = useState('all');
  const [sortBy, setSortBy] = useState('newest');
  const [viewMode, setViewMode] = useState('card');
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [updatingId, setUpdatingId] = useState(null);
  const [statusSheet, setStatusSheet] = useState(null);
  const [courierName, setCourierName] = useState('');
  const [courierNumber, setCourierNumber] = useState('');
  const [cancellationReason, setCancellationReason] = useState('');
  const [cancellationNotes, setCancellationNotes] = useState('');

  const fetchOrders = useCallback(async (isRefresh = false) => {
    setLoading(!isRefresh);
    setLoadError('');
    try {
      const { data } = await api.get('/orders', {
        params: { status: 'all' },
      });
      setOrders(getRecords(data).map(normalizeOrder));
    } catch (error) {
      setLoadError(error?.message || 'Could not load orders.');
      setOrders([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  useEffect(() => {
    if (!refreshRequest) return;
    fetchOrders(true).finally(() => onRefreshComplete?.());
  }, [fetchOrders, onRefreshComplete, refreshRequest]);

  const statusOptions = useMemo(() => [...new Set(orders.map((order) => order.status).filter(Boolean))]
    .sort((a, b) => a.localeCompare(b)), [orders]);
  const paymentOptions = useMemo(() => [...new Set(orders.map((order) => order.paymentStatus).filter(Boolean))]
    .sort((a, b) => a.localeCompare(b)), [orders]);

  const filteredOrders = useMemo(() => {
    const query = search.trim().toLowerCase();
    const filtered = orders.filter((order) => {
      const matchesSearch = !query || [
        order.orderNo,
        order.customerName,
        order.customerPhone,
        order.customerEmail,
        order.status,
        order.orderType,
        order.paymentStatus,
      ].some((value) => String(value || '').toLowerCase().includes(query));
      const matchesStatus = statusFilter === 'all'
        || String(order.status).toLowerCase() === statusFilter.toLowerCase();
      const matchesPayment = paymentFilter === 'all'
        || String(order.paymentStatus).toLowerCase() === paymentFilter.toLowerCase();
      return matchesSearch && matchesStatus && matchesPayment;
    });
    return [...filtered].sort((a, b) => {
      if (sortBy === 'oldest') {
        return new Date(a.createdAt || 0).getTime() - new Date(b.createdAt || 0).getTime();
      }
      if (sortBy === 'amount_high') return b.totalAmount - a.totalAmount;
      if (sortBy === 'amount_low') return a.totalAmount - b.totalAmount;
      return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
    });
  }, [orders, paymentFilter, search, sortBy, statusFilter]);

  const today = new Date();
  const todayKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  const totalAmount = orders.reduce((sum, order) => sum + order.totalAmount, 0);
  const todayCount = orders.filter((order) => {
    const date = new Date(order.createdAt);
    const key = Number.isNaN(date.getTime())
      ? ''
      : `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
    return key === todayKey;
  }).length;
  const activeCount = orders.filter((order) =>
    ['order placed', 'pending', 'confirmed', 'processing', 'packed', 'shipped'].includes(String(order.status).toLowerCase()),
  ).length;

  const openStatusSheet = (order) => {
    setSelectedOrder(order);
    setCourierName(order.courierName || '');
    setCourierNumber(order.courierNumber || '');
    setCancellationReason('');
    setCancellationNotes('');
    setStatusSheet(true);
  };

  const updateStatus = async (status, details = {}) => {
    if (!selectedOrder) return;
    setUpdatingId(selectedOrder.id);
    try {
      await api.put(`/orders/${selectedOrder.id}/status`, {
        status,
        courierName: details.courierName,
        courierNumber: details.courierNumber,
        cancellationReason: details.cancellationReason,
        cancellationNotes: details.cancellationNotes,
      });
      setOrders((current) => current.map((order) => (
        order.id === selectedOrder.id
          ? {
              ...order,
              status,
              courierName: details.courierName || order.courierName,
              courierNumber: details.courierNumber || order.courierNumber,
            }
          : order
      )));
      setStatusSheet(false);
      setSelectedOrder(null);
      Alert.alert('Order updated', `Status changed to ${status}.`);
    } catch (error) {
      Alert.alert('Could not update order', error?.message || 'Please try again.');
    } finally {
      setUpdatingId(null);
    }
  };

  const summaryWidthClass = width >= 980 ? 'w-[23.8%]' : 'w-[48.5%]';
  const summaryCards = [
    {
      label: 'Total Orders',
      value: orders.length,
      sub: 'All studio orders',
      Icon: ShoppingBagIcon,
      iconBgClass: 'bg-primary',
      glowClass: 'bg-primary/10',
      borderClass: 'border-primary/20',
      pillBgClass: 'bg-primary/10',
      pillTextClass: 'text-primary',
      dotClass: 'bg-primary',
    },
    {
      label: 'Today’s Orders',
      value: todayCount,
      sub: 'Placed today',
      Icon: CalendarDaysIcon,
      iconBgClass: 'bg-success',
      glowClass: 'bg-success/10',
      borderClass: 'border-success/20',
      pillBgClass: 'bg-success/10',
      pillTextClass: 'text-success',
      dotClass: 'bg-success',
    },
    {
      label: 'Active Queue',
      value: activeCount,
      sub: 'Pending & in progress',
      Icon: ClipboardListIcon,
      iconBgClass: 'bg-warning',
      glowClass: 'bg-warning/10',
      borderClass: 'border-warning/20',
      pillBgClass: 'bg-warning/10',
      pillTextClass: 'text-warning',
      dotClass: 'bg-warning',
    },
    {
      label: 'Order Value',
      value: formatCurrency(totalAmount),
      sub: 'Total order value',
      Icon: ReceiptTextIcon,
      iconBgClass: 'bg-info',
      glowClass: 'bg-info/10',
      borderClass: 'border-info/20',
      pillBgClass: 'bg-info/10',
      pillTextClass: 'text-info',
      dotClass: 'bg-info',
    },
  ];

  return (
    <View className="mt-5">
      <View className="flex-row flex-wrap justify-between gap-y-3">
        {summaryCards.map((card) => {
          const Icon = card.Icon;
          return (
            <View
              key={card.label}
              className={`relative min-h-[144px] justify-between overflow-hidden rounded-[22px] border bg-surface p-3.5 shadow-sm ${card.borderClass} ${summaryWidthClass}`}
            >
              <View
                pointerEvents="none"
                className={`absolute -right-7 -top-7 h-24 w-24 rounded-full ${card.glowClass}`}
              />
              <View
                pointerEvents="none"
                className={`absolute -bottom-8 -right-4 h-16 w-16 rounded-full opacity-60 ${card.glowClass}`}
              />

              <View className="z-10 flex-row items-center justify-between">
                <View
                  className={`h-11 w-11 items-center justify-center rounded-2xl shadow-sm ${card.iconBgClass}`}
                >
                  <Icon color={colors.surface} size={20} strokeWidth={2.2} />
                </View>
              </View>

              <View className="z-10 mt-3.5">
                <Text
                  numberOfLines={1}
                  className="text-[11px] font-bold uppercase tracking-[0.4px] text-muted"
                >
                  {card.label}
                </Text>
                <Text
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.75}
                  className="mt-1 text-[24px] font-black tracking-tight text-primary-dark"
                >
                  {card.value}
                </Text>
              </View>

              <View
                className={`z-10 mt-2.5 max-w-full flex-row items-center gap-1.5 self-start rounded-full px-2.5 py-1 ${card.pillBgClass}`}
              >
                <View className={`h-1.5 w-1.5 shrink-0 rounded-full ${card.dotClass}`} />
                <Text
                  numberOfLines={1}
                  className={`shrink text-[10px] font-bold ${card.pillTextClass}`}
                >
                  {card.sub}
                </Text>
              </View>
            </View>
          );
        })}
      </View>

      <View className="mt-4 flex-row items-start gap-2">
        <View className="flex-1">
          <GlobalSearchFilter
            value={search}
            onSearchChange={setSearch}
            fields={[
              {
                key: 'status',
                label: 'Status',
                type: 'select',
                options: [
                  { label: 'All statuses', value: 'all' },
                  ...statusOptions.map((status) => ({ label: status, value: status })),
                ],
              },
              {
                key: 'payment',
                label: 'Payment status',
                type: 'select',
                options: [
                  { label: 'All payments', value: 'all' },
                  ...paymentOptions.map((status) => ({ label: status, value: status })),
                ],
              },
            ]}
            appliedFilters={{
              ...(statusFilter === 'all' ? {} : { status: statusFilter }),
              ...(paymentFilter === 'all' ? {} : { payment: paymentFilter }),
            }}
            onApplyFilters={(filters) => {
              setStatusFilter(filters.status || 'all');
              setPaymentFilter(filters.payment || 'all');
            }}
            onResetFilters={() => {
              setStatusFilter('all');
              setPaymentFilter('all');
            }}

          />
        </View>

      </View>

      {loading ? (
        <SkeletonList variant="list" count={4} className="mt-4" />
      ) : loadError ? (
        <View className="mt-4 min-h-52 items-center justify-center rounded-2xl border border-border bg-surface px-6">
          <Text className="text-center text-sm font-bold text-danger">{loadError}</Text>
          <Pressable onPress={() => fetchOrders()} className="mt-4 h-11 justify-center rounded-xl bg-primary px-5">
            <Text className="text-xs font-bold text-surface">Try again</Text>
          </Pressable>
        </View>
      ) : filteredOrders.length === 0 ? (
        <View className="mt-4 min-h-52 items-center justify-center rounded-2xl border border-border bg-surface px-6">
          <ShoppingBagIcon color={colors.muted} size={28} />
          <Text className="mt-3 text-sm font-bold text-primary">No orders found</Text>
          <Text className="mt-1 text-xs text-muted">Try changing your search or filters.</Text>
        </View>
      ) : (
        <View className={viewMode === 'card' && width >= 700 ? 'mt-4 flex-row flex-wrap gap-3' : 'mt-4 gap-3'}>
          {filteredOrders.map((order) => (
            <View
              key={order.id}
              className={`${viewMode === 'card' && width >= 700 ? 'w-[48%]' : 'w-full'} overflow-hidden rounded-[20px] border border-[#E9DDD7] bg-surface shadow-sm`}
            >
              <View className="p-4">
                <View className="flex-row items-center justify-between gap-3">
                  <View className="min-w-0 flex-1 flex-row items-center gap-3">
                    <View className="h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-primary/10">
                      <ShoppingBagIcon color={colors.primary} size={20} strokeWidth={1.9} />
                    </View>
                    <View className="min-w-0 flex-1">
                      <Text className="text-[9px] font-bold uppercase tracking-[0.8px] text-muted">
                        Order number
                      </Text>
                      <Text numberOfLines={1} className="mt-0.5 text-[15px] font-black text-primary">
                        #{order.orderNo}
                      </Text>
                    </View>
                  </View>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Update status for order ${order.orderNo}`}
                    onPress={() => openStatusSheet(order)}
                    disabled={updatingId === order.id}
                    className={`shrink-0 rounded-full border px-2.5 py-1.5 ${statusClasses(order.status)}`}
                  >
                    <Text numberOfLines={1} className="text-[9px] font-bold">
                      {order.status}
                    </Text>
                  </Pressable>
                </View>

                <View className="mt-4 rounded-2xl border border-[#F0E7E1] bg-[#FFFCFA] p-3">
                  <Text className="text-[9px] font-bold uppercase tracking-[0.7px] text-muted">
                    Customer
                  </Text>
                  <Text numberOfLines={1} className="mt-1 text-[14px] font-extrabold text-text">
                    {order.customerName}
                  </Text>
                  <View className="mt-1 flex-row items-center justify-between gap-2">
                    <Text numberOfLines={1} className="min-w-0 flex-1 text-[10px] text-muted">
                      {order.customerPhone || order.orderType}
                    </Text>
                    {order.customerPhone ? (
                      <Text numberOfLines={1} className="shrink text-[10px] text-muted">
                        {order.orderType}
                      </Text>
                    ) : null}
                  </View>
                </View>

                <View className="mt-3 flex-row items-center justify-between gap-3">
                  <View className="min-w-0 flex-1">
                    <Text className="text-[8px] font-bold uppercase tracking-[0.8px] text-muted">
                      Order amount
                    </Text>
                    <Text numberOfLines={1} adjustsFontSizeToFit className="mt-0.5 text-[20px] font-black text-primary-dark">
                      {formatCurrency(order.totalAmount)}
                    </Text>
                  </View>
                  <View className="items-end">
                    <View className={`rounded-full border px-2.5 py-1 ${paymentStatusClasses(order.paymentStatus)}`}>
                      <Text numberOfLines={1} className="text-[9px] font-bold">
                        {order.paymentStatus}
                      </Text>
                    </View>
                    <View className="mt-1.5 flex-row items-center gap-1">
                      <CalendarDaysIcon color={colors.muted} size={11} />
                      <Text className="text-[9px] text-muted">{formatDate(order.createdAt)}</Text>
                    </View>
                  </View>
                </View>
              </View>

              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`View details for order ${order.orderNo}`}
                onPress={() => onViewOrder?.(order)}
                className="mx-3 mb-3 min-h-11 flex-row items-center justify-between rounded-xl bg-primary px-3.5 active:opacity-80"
              >
                <Text className="text-xs font-bold text-surface">View Order Details</Text>
                <View className="h-7 w-7 items-center justify-center rounded-full bg-white/15">
                  <ChevronRightIcon color={colors.surface} size={16} strokeWidth={2.2} />
                </View>
              </Pressable>
            </View>
          ))}
        </View>
      )}

      <Modal visible={Boolean(selectedOrder && !statusSheet)} transparent animationType="slide" onRequestClose={() => setSelectedOrder(null)} statusBarTranslucent>
        {selectedOrder ? (
          <View className="flex-1 justify-end">
            <Pressable onPress={() => setSelectedOrder(null)} className="absolute inset-0 bg-black/50" />
            <View className="rounded-t-[26px] bg-surface pb-4" style={{ maxHeight: height - insets.top - 12, marginTop: insets.top + 12 }}>
              <View className="mt-2 h-1 w-[38px] self-center rounded-full bg-border" />
              <View className="flex-row items-start justify-between px-5 py-4">
                <View>
                  <Text className="text-[10px] font-bold uppercase text-primary">Order Details</Text>
                  <Text className="mt-1 text-xl font-black text-text">#{selectedOrder.orderNo}</Text>
                </View>
                <Pressable onPress={() => setSelectedOrder(null)} className="h-9 w-9 items-center justify-center rounded-full bg-background">
                  <XIcon color={colors.muted} size={18} />
                </Pressable>
              </View>
              <ScrollView className="px-5 pb-4">
                {[
                  ['Customer', selectedOrder.customerName],
                  ['Phone', selectedOrder.customerPhone || '—'],
                  ['Email', selectedOrder.customerEmail || '—'],
                  ['Order type', selectedOrder.orderType],
                  ['Status', selectedOrder.status],
                  ['Payment', `${selectedOrder.paymentStatus} · ${selectedOrder.paymentMethod}`],
                  ['Total', formatCurrency(selectedOrder.totalAmount)],
                  ['Paid', formatCurrency(selectedOrder.paidAmount)],
                  ['Balance due', formatCurrency(selectedOrder.balanceDue)],
                  ['Date', formatDate(selectedOrder.createdAt)],
                ].map(([label, value]) => (
                  <View key={label} className="mb-3 rounded-xl border border-border bg-background p-3">
                    <Text className="text-[10px] font-bold uppercase text-muted">{label}</Text>
                    <Text className="mt-1 text-sm font-semibold text-text">{value}</Text>
                  </View>
                ))}
              </ScrollView>
            </View>
          </View>
        ) : null}
      </Modal>

      <Modal visible={Boolean(statusSheet)} transparent animationType="slide" onRequestClose={() => setStatusSheet(false)} statusBarTranslucent>
        {selectedOrder ? (
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            className="flex-1 justify-end"
          >
            <Pressable onPress={() => setStatusSheet(false)} className="absolute inset-0 bg-black/50" />
            <View
              className="rounded-t-[26px] bg-surface"
              style={{
                maxHeight: height - insets.top - 12,
                marginTop: insets.top + 12,
                paddingBottom: insets.bottom || 16,
              }}
            >
              <View className="mt-2 h-1 w-[38px] self-center rounded-full bg-border" />
              <View className="px-5 py-4">
                <Text className="text-[10px] font-bold uppercase text-primary">Update Order Status</Text>
                <Text className="mt-1 text-lg font-black text-text">#{selectedOrder.orderNo}</Text>
              </View>
              <ScrollView
                className="px-5"
                contentContainerClassName="pb-4"
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
              >
                {(STATUS_FLOW[selectedOrder.status] || ['Processing', 'Cancelled']).map((status) => (
                  <Pressable
                    key={status}
                    disabled={updatingId === selectedOrder.id}
                    onPress={() => {
                      if (status === 'Shipped') {
                        setStatusSheet('Shipped');
                        return;
                      }
                      if (status === 'Cancelled') {
                        setStatusSheet('Cancelled');
                        return;
                      }
                      setStatusSheet(false);
                      updateStatus(status);
                    }}
                    className="mb-2 h-12 items-center justify-center rounded-xl border border-border bg-background"
                  >
                    <Text className="text-sm font-bold text-primary">{status}</Text>
                  </Pressable>
                ))}

                {statusSheet === 'Shipped' ? (
                  <View className="mt-2">
                    <Text className="mb-1.5 text-xs font-bold text-text">Courier Name *</Text>
                    <TextInput value={courierName} onChangeText={setCourierName} placeholder="Courier name" placeholderTextColor={colors.muted} className="mb-3 h-12 rounded-xl border border-border px-4 text-sm text-text" />
                    <Text className="mb-1.5 text-xs font-bold text-text">Courier / Tracking Number *</Text>
                    <TextInput value={courierNumber} onChangeText={setCourierNumber} placeholder="Tracking number" placeholderTextColor={colors.muted} className="h-12 rounded-xl border border-border px-4 text-sm text-text" />
                    <Pressable
                      onPress={() => {
                        if (!courierName.trim() || !courierNumber.trim()) {
                          Alert.alert('Required', 'Enter courier name and tracking number.');
                          return;
                        }
                        updateStatus('Shipped', { courierName: courierName.trim(), courierNumber: courierNumber.trim() });
                      }}
                      className="mt-4 h-12 items-center justify-center rounded-xl bg-primary"
                    >
                      <Text className="text-sm font-bold text-surface">Mark as Shipped</Text>
                    </Pressable>
                  </View>
                ) : null}

                {statusSheet === 'Cancelled' ? (
                  <View className="mt-2">
                    <Text className="mb-1.5 text-xs font-bold text-text">Cancellation Reason *</Text>
                    {CANCELLATION_REASONS.map((reason) => (
                      <Pressable key={reason} onPress={() => setCancellationReason(reason)} className={`mb-2 h-10 justify-center rounded-lg border px-3 ${cancellationReason === reason ? 'border-primary bg-primary' : 'border-border bg-surface'}`}>
                        <Text className={`text-xs font-bold ${cancellationReason === reason ? 'text-surface' : 'text-muted'}`}>{reason}</Text>
                      </Pressable>
                    ))}
                    <TextInput value={cancellationNotes} onChangeText={setCancellationNotes} placeholder="Notes (optional)" placeholderTextColor={colors.muted} multiline textAlignVertical="top" className="mt-2 min-h-20 rounded-xl border border-border px-4 py-3 text-sm text-text" />
                    <Pressable
                      onPress={() => {
                        if (!cancellationReason) {
                          Alert.alert('Required', 'Select a cancellation reason.');
                          return;
                        }
                        updateStatus('Cancelled', { cancellationReason, cancellationNotes: cancellationNotes.trim() });
                      }}
                      className="mt-4 h-12 items-center justify-center rounded-xl bg-danger"
                    >
                      <Text className="text-sm font-bold text-surface">Cancel Order</Text>
                    </Pressable>
                  </View>
                ) : null}
              </ScrollView>
              {statusSheet === true ? (
                <View className="border-t border-border px-5 py-4">
                  <Pressable onPress={() => setStatusSheet(false)} className="h-11 items-center justify-center rounded-xl border border-border">
                    <Text className="text-sm font-bold text-text">Close</Text>
                  </Pressable>
                </View>
              ) : null}
            </View>
          </KeyboardAvoidingView>
        ) : null}
      </Modal>
    </View>
  );
}
