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
import CheckIcon from 'lucide-react-native/icons/check';
import CircleAlertIcon from 'lucide-react-native/icons/circle-alert';
import PackageIcon from 'lucide-react-native/icons/package';
import RefreshIcon from 'lucide-react-native/icons/refresh-cw';
import TruckIcon from 'lucide-react-native/icons/truck';
import UserIcon from 'lucide-react-native/icons/user-round';
import api from '../../api';
import { colors } from '../../theme/colors';

const FORWARD_STATUSES = ['Order Placed', 'Confirmed', 'Processing', 'Packed', 'Shipped', 'Delivered', 'Bill Completed'];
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
    : date.toLocaleString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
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

function parseArray(value) {
  if (Array.isArray(value)) return value;
  if (typeof value !== 'string') return [];
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function getAvailableStatuses(status) {
  const normalized = String(status || 'Order Placed').toLowerCase();
  if (['cancelled', 'canceled', 'delivered', 'bill completed', 'completed'].includes(normalized)) return [];
  if (normalized.includes('shipped')) return ['Delivered', 'Cancelled'];
  if (normalized.includes('packed')) return ['Shipped', 'Cancelled'];
  if (normalized.includes('processing')) return ['Packed', 'Shipped', 'Cancelled'];
  if (normalized.includes('confirmed')) return ['Processing', 'Packed', 'Cancelled'];
  return ['Confirmed', 'Processing', 'Cancelled'];
}

export default function Orderdetails({ order, onNavigate }) {
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [rawOrder, setRawOrder] = useState(order?.raw || order || null);
  const [loading, setLoading] = useState(!rawOrder);
  const [loadError, setLoadError] = useState('');
  const [updating, setUpdating] = useState(false);
  const [statusSheet, setStatusSheet] = useState(false);
  const [courierName, setCourierName] = useState('');
  const [courierNumber, setCourierNumber] = useState('');
  const [cancellationReason, setCancellationReason] = useState('');
  const [cancellationNotes, setCancellationNotes] = useState('');

  const loadOrder = useCallback(async () => {
    if (!order?.id && !order?.orderNo) return;
    setLoading(true);
    setLoadError('');
    try {
      const { data } = await api.get('/orders', { params: { status: 'all' } });
      const rows = Array.isArray(data) ? data : data?.orders || data?.data || [];
      const found = rows.find((item) =>
        String(item.id) === String(order.id)
        || String(item.order_no) === String(order.orderNo),
      );
      if (!found) throw new Error(`Order #${order.orderNo || order.id} was not found.`);
      setRawOrder(found);
    } catch (error) {
      setLoadError(error?.message || 'Could not load order details.');
    } finally {
      setLoading(false);
    }
  }, [order]);

  useEffect(() => {
    if (order?.raw) setRawOrder(order.raw);
    else loadOrder();
  }, [loadOrder, order]);

  const details = useMemo(() => {
    if (!rawOrder) return null;
    const customer = parseObject(rawOrder.customer);
    const customers = parseArray(rawOrder.customers).length
      ? parseArray(rawOrder.customers)
      : [customer].filter((item) => Object.keys(item).length > 0);
    const items = parseArray(rawOrder.items);
    const subtotal = Number(rawOrder.sub_total) || items.reduce((sum, item) =>
      sum + (Number(item.quantity) || 0) * (Number(item.price) || 0), 0);
    const discount = Math.max(0, Number(rawOrder.discount_amount) || 0);
    const gst = Math.max(0, Number(rawOrder.gst_amount) || 0);
    const delivery = Math.max(0, Number(rawOrder.delivery_charge) || 0);
    const total = Number(rawOrder.total_amount) != null && Number.isFinite(Number(rawOrder.total_amount))
      ? Number(rawOrder.total_amount)
      : Math.max(0, subtotal - discount + gst + delivery);
    const paid = rawOrder.paid_amount != null
      ? Math.max(0, Number(rawOrder.paid_amount) || 0)
      : null;
    return {
      orderNumber: rawOrder.order_no || rawOrder.id,
      status: rawOrder.status || rawOrder.order_status || 'Order Placed',
      customerName: rawOrder.customer_name || customer.name || 'Guest Customer',
      customers,
      items,
      subtotal,
      discount,
      gst,
      gstRate: Number(rawOrder.gst_rate) || 0,
      delivery,
      total,
      paid,
      balance: rawOrder.balance_due != null
        ? Math.max(0, Number(rawOrder.balance_due) || 0)
        : paid != null ? Math.max(0, total - paid) : null,
      paymentStatus: rawOrder.payment_status || 'Unpaid',
      paymentMethod: rawOrder.payment_method || 'Not specified',
      orderType: rawOrder.order_type || 'Dress Order',
      createdAt: rawOrder.created_at,
      courierName: rawOrder.courier_name || '',
      courierNumber: rawOrder.courier_number || '',
      cancellationReason: rawOrder.cancellation_reason || '',
      cancellationNotes: rawOrder.cancellation_notes || '',
    };
  }, [rawOrder]);

  const updateStatus = async (status, extra = {}) => {
    if (!rawOrder?.id) return;
    setUpdating(true);
    try {
      await api.put(`/orders/${rawOrder.id}/status`, {
        status,
        courierName: extra.courierName,
        courierNumber: extra.courierNumber,
        cancellationReason: extra.cancellationReason,
        cancellationNotes: extra.cancellationNotes,
      });
      setRawOrder((current) => ({
        ...current,
        status,
        courier_name: extra.courierName ?? current.courier_name,
        courier_number: extra.courierNumber ?? current.courier_number,
        cancellation_reason: extra.cancellationReason ?? current.cancellation_reason,
        cancellation_notes: extra.cancellationNotes ?? current.cancellation_notes,
      }));
      setStatusSheet(false);
      Alert.alert('Order updated', `Status changed to ${status}.`);
    } catch (error) {
      Alert.alert('Could not update order', error?.message || 'Please try again.');
    } finally {
      setUpdating(false);
    }
  };

  const normalizedStatus = details?.status || 'Order Placed';
  const isCancelled = String(normalizedStatus).toLowerCase().includes('cancel');
  const statusIndex = FORWARD_STATUSES.findIndex((status) =>
    String(status).toLowerCase() === String(normalizedStatus).toLowerCase(),
  );
  const availableStatuses = details ? getAvailableStatuses(normalizedStatus) : [];

  return (
    <View className="w-full flex-1">
      <View className="z-10 w-full border-b border-border bg-surface shadow-sm">
        <View className="min-h-16 w-full max-w-[1080px] flex-row items-center justify-between gap-3 self-center px-4 py-2.5">
          <View className="min-w-0 flex-1 flex-row items-center gap-3">
            <Pressable
              accessibilityLabel="Back to orders"
              accessibilityRole="button"
              onPress={() => onNavigate?.('Orders')}
              className="h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-border bg-background active:opacity-75"
            >
              <ArrowLeftIcon color={colors.primary} size={20} />
            </Pressable>
            <View className="min-w-0 flex-1">
              <Text
                numberOfLines={1}
                className="text-[18px] font-extrabold tracking-tight text-primary-dark"
              >
                {details ? `Order #${details.orderNumber}` : 'Order Details'}
              </Text>
              <Text numberOfLines={1} className="mt-0.5 text-xs text-muted">
                {details
                  ? `${details.customerName} · ${normalizedStatus}`
                  : 'View order items, payment and delivery information.'}
              </Text>
            </View>
          </View>

          <Pressable
            accessibilityLabel="Refresh order details"
            accessibilityRole="button"
            className="h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-border bg-background active:opacity-75 disabled:opacity-50"
            disabled={loading}
            onPress={loadOrder}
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
        <View className="w-full max-w-[1080px] gap-4 self-center px-4">
          {loading ? (
            <View className="min-h-64 items-center justify-center rounded-2xl border border-border bg-surface p-8">
              <ActivityIndicator color={colors.primary} />
              <Text className="mt-3 text-xs font-bold uppercase tracking-wider text-muted">
                Loading order details...
              </Text>
            </View>
          ) : loadError || !details ? (
            <View className="min-h-64 items-center justify-center rounded-2xl border border-danger/20 bg-danger/5 px-6 py-8">
              <CircleAlertIcon color={colors.danger} size={28} />
              <Text className="mt-3 text-center text-sm font-bold text-danger">
                {loadError || 'Order not found'}
              </Text>
              <View className="mt-4 flex-row gap-2">
                <Pressable onPress={loadOrder} className="h-11 justify-center rounded-xl bg-primary px-5 active:opacity-80">
                  <Text className="text-xs font-bold text-surface">Try again</Text>
                </Pressable>
                <Pressable
                  onPress={() => onNavigate?.('Orders')}
                  className="h-11 justify-center rounded-xl border border-border bg-surface px-5 active:opacity-80"
                >
                  <Text className="text-xs font-bold text-text">Back to orders</Text>
                </Pressable>
              </View>
            </View>
          ) : (
            <>
              <View className="overflow-hidden rounded-2xl bg-primary-dark p-5">
                <Text className="text-[10px] font-bold uppercase tracking-wider text-accent">{details.orderType}</Text>
                <View className="mt-2 flex-row items-center justify-between gap-3">
                  <Text className="flex-1 text-xl font-black text-surface">Order #{details.orderNumber}</Text>
                  {availableStatuses.length > 0 ? (
                    <Pressable onPress={() => setStatusSheet(true)} className="rounded-full border border-surface/20 bg-surface/10 px-3.5 py-2 active:opacity-80">
                      <Text className="text-[11px] font-bold text-surface">Update Status</Text>
                    </Pressable>
                  ) : null}
                </View>
                <Text className="mt-2 text-xs text-surface/75">{formatDate(details.createdAt)} · {details.customerName}</Text>
              </View>

              <View className="rounded-2xl border border-border bg-surface p-4">
        <View className="flex-row items-center">
          <View className="h-9 w-9 items-center justify-center rounded-xl bg-primary/10">
            <TruckIcon color={colors.primary} size={17} />
          </View>
          <View className="ml-3">
            <Text className="text-sm font-bold text-text">Order Fulfillment</Text>
            <Text className="mt-1 text-[11px] text-muted">Current stage: {normalizedStatus}</Text>
          </View>
        </View>
        {isCancelled ? (
          <View className="mt-4 rounded-xl border border-danger/20 bg-danger/10 p-3">
            <Text className="text-sm font-bold text-danger">Order Cancelled</Text>
          </View>
        ) : (
          <View className="mt-4 flex-row items-center">
            {FORWARD_STATUSES.slice(0, 6).map((status, index) => {
              const complete = statusIndex > index;
              const current = statusIndex === index;
              return (
                <React.Fragment key={status}>
                  {index > 0 ? <View className={`h-1 flex-1 ${complete ? 'bg-primary' : 'bg-border'}`} /> : null}
                  <View className={`h-8 w-8 items-center justify-center rounded-full ${complete || current ? 'bg-primary' : 'bg-border'}`}>
                    {complete ? <CheckIcon color={colors.surface} size={13} /> : <Text className={`text-[9px] font-bold ${current ? 'text-surface' : 'text-muted'}`}>{index + 1}</Text>}
                  </View>
                </React.Fragment>
              );
            })}
          </View>
        )}
      </View>

      <View className="gap-3">
        {[
          ['Order Total', formatCurrency(details.total), `${details.items.length} products`],
          ['Payment', details.paymentMethod, details.paymentStatus],
          ['Payment Balance', details.paid != null ? formatCurrency(details.paid) : '—', details.balance != null ? `Due: ${formatCurrency(details.balance)}` : 'Balance unavailable'],
          ['Order Type', details.orderType, details.createdAt ? formatDate(details.createdAt) : '—'],
        ].map(([label, value, sub]) => (
          <View key={label} className="min-h-24 justify-between rounded-2xl border border-border bg-surface p-4">
            <Text className="text-[10px] font-bold uppercase tracking-wider text-muted">{label}</Text>
            <Text className="mt-2 text-lg font-black text-primary">{value}</Text>
            <Text className="mt-1 text-[11px] text-muted">{sub}</Text>
          </View>
        ))}
      </View>

      <View className="rounded-2xl border border-border bg-surface p-4">
        <View className="flex-row items-center">
          <PackageIcon color={colors.primary} size={18} />
          <Text className="ml-2 text-sm font-bold text-text">Ordered Items</Text>
        </View>
        {details.items.length ? details.items.map((item, index) => {
          const quantity = Number(item.quantity) || 0;
          const price = Number(item.price) || 0;
          return (
            <View key={`${item.product_id || item.product_name}-${index}`} className="mt-3 flex-row items-center border-t border-border pt-3">
              <View className="h-12 w-12 items-center justify-center rounded-xl bg-background">
                <PackageIcon color={colors.primary} size={18} />
              </View>
              <View className="ml-3 flex-1">
                <Text className="text-sm font-bold text-text">{item.product_name || 'Product'}</Text>
                <Text className="mt-1 text-[10px] text-muted">
                  {[item.category, item.color, item.size].filter(Boolean).join(' · ') || 'No variant details'}
                </Text>
                <Text className="mt-1 text-[10px] text-muted">{quantity} × {formatCurrency(price)}</Text>
              </View>
              <Text className="text-sm font-black text-primary">{formatCurrency(quantity * price)}</Text>
            </View>
          );
        }) : (
          <Text className="mt-4 text-center text-xs text-muted">No item breakdown available.</Text>
        )}
        <View className="mt-4 border-t border-border pt-3">
          <View className="flex-row justify-between"><Text className="text-xs text-muted">Subtotal</Text><Text className="text-xs font-bold text-text">{formatCurrency(details.subtotal)}</Text></View>
          {details.discount > 0 ? <View className="mt-2 flex-row justify-between"><Text className="text-xs text-muted">Discount</Text><Text className="text-xs font-bold text-success">−{formatCurrency(details.discount)}</Text></View> : null}
          {details.gst > 0 ? <View className="mt-2 flex-row justify-between"><Text className="text-xs text-muted">GST ({details.gstRate}%)</Text><Text className="text-xs font-bold text-text">{formatCurrency(details.gst)}</Text></View> : null}
          <View className="mt-2 flex-row justify-between"><Text className="text-xs text-muted">Delivery</Text><Text className="text-xs font-bold text-text">{details.delivery > 0 ? formatCurrency(details.delivery) : 'Free'}</Text></View>
          <View className="mt-3 flex-row justify-between rounded-xl bg-primary/10 px-3 py-3"><Text className="text-sm font-black text-primary-dark">Grand Total</Text><Text className="text-sm font-black text-primary-dark">{formatCurrency(details.total)}</Text></View>
        </View>
      </View>

      <View className="rounded-2xl border border-border bg-surface p-4">
        <View className="flex-row items-center">
          <UserIcon color={colors.primary} size={18} />
          <Text className="ml-2 text-sm font-bold text-text">Customer Information</Text>
        </View>
        {details.customers.map((customer, index) => {
          const address = [customer.address, customer.city, customer.district, customer.state, customer.pincode].filter(Boolean).join(', ');
          return (
            <View key={`${customer.phone || customer.email || index}`} className="mt-3 rounded-xl border border-border bg-background p-3">
              <Text className="text-sm font-bold text-text">{customer.name || details.customerName}</Text>
              {customer.phone ? <Text className="mt-1 text-xs text-muted">{customer.phone}</Text> : null}
              {customer.email ? <Text className="mt-1 text-xs text-muted">{customer.email}</Text> : null}
              {address ? <Text className="mt-2 text-xs leading-5 text-text">{address}</Text> : null}
            </View>
          );
        })}
      </View>

      {(details.courierName || details.courierNumber) ? (
        <View className="rounded-2xl border border-info/20 bg-info/5 p-4">
          <View className="flex-row items-center"><TruckIcon color={colors.info} size={18} /><Text className="ml-2 text-sm font-bold text-text">Courier & Tracking</Text></View>
          <Text className="mt-3 text-xs text-muted">Courier: {details.courierName || 'Not specified'}</Text>
          <Text className="mt-1 text-xs text-muted">Tracking: {details.courierNumber || 'Not assigned'}</Text>
        </View>
      ) : null}

      {isCancelled && (details.cancellationReason || details.cancellationNotes) ? (
        <View className="rounded-2xl border border-danger/20 bg-danger/5 p-4">
          <Text className="text-sm font-bold text-danger">Cancellation Details</Text>
          {details.cancellationReason ? <Text className="mt-2 text-xs text-text">Reason: {details.cancellationReason}</Text> : null}
          {details.cancellationNotes ? <Text className="mt-2 text-xs text-text">Notes: {details.cancellationNotes}</Text> : null}
        </View>
      ) : null}

            </>
          )}
        </View>
      </ScrollView>

      {details ? (
        <Modal visible={statusSheet} transparent animationType="slide" onRequestClose={() => setStatusSheet(false)} statusBarTranslucent>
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
                <Text className="mt-1 text-lg font-black text-text">#{details.orderNumber}</Text>
              </View>
              <ScrollView
                className="px-5"
                contentContainerClassName="pb-4"
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
              >
                {availableStatuses.map((status) => (
                  <Pressable
                    key={status}
                    disabled={updating}
                    onPress={() => {
                      if (status !== 'Shipped' && status !== 'Cancelled') {
                        setStatusSheet(false);
                        updateStatus(status);
                      }
                    }}
                    className="mb-2 h-12 items-center justify-center rounded-xl border border-border bg-background"
                  >
                    <Text className="text-sm font-bold text-primary">{status}</Text>
                  </Pressable>
                ))}
                {availableStatuses.includes('Shipped') ? (
                  <View className="mt-2">
                    <Text className="mb-1.5 text-xs font-bold text-text">Courier Name *</Text>
                    <TextInput value={courierName} onChangeText={setCourierName} placeholder="Courier name" placeholderTextColor={colors.muted} className="mb-3 h-12 rounded-xl border border-border px-4 text-sm text-text" />
                    <Text className="mb-1.5 text-xs font-bold text-text">Tracking Number *</Text>
                    <TextInput value={courierNumber} onChangeText={setCourierNumber} placeholder="Tracking number" placeholderTextColor={colors.muted} className="h-12 rounded-xl border border-border px-4 text-sm text-text" />
                    <Pressable
                      disabled={updating}
                      onPress={() => {
                        if (!courierName.trim() || !courierNumber.trim()) {
                          Alert.alert('Required', 'Enter courier name and tracking number.');
                          return;
                        }
                        updateStatus('Shipped', { courierName: courierName.trim(), courierNumber: courierNumber.trim() });
                      }}
                      className="mt-4 h-12 items-center justify-center rounded-xl bg-primary"
                    >
                      <Text className="text-sm font-bold text-surface">{updating ? 'Saving...' : 'Mark as Shipped'}</Text>
                    </Pressable>
                  </View>
                ) : null}
                {availableStatuses.includes('Cancelled') ? (
                  <View className="mt-2">
                    <Text className="mb-1.5 text-xs font-bold text-text">Cancellation Reason *</Text>
                    {CANCELLATION_REASONS.map((reason) => (
                      <Pressable key={reason} onPress={() => setCancellationReason(reason)} className={`mb-2 h-10 justify-center rounded-lg border px-3 ${cancellationReason === reason ? 'border-danger bg-danger' : 'border-border bg-surface'}`}>
                        <Text className={`text-xs font-bold ${cancellationReason === reason ? 'text-surface' : 'text-muted'}`}>{reason}</Text>
                      </Pressable>
                    ))}
                    <TextInput value={cancellationNotes} onChangeText={setCancellationNotes} placeholder="Notes (optional)" placeholderTextColor={colors.muted} multiline textAlignVertical="top" className="mt-2 min-h-20 rounded-xl border border-border px-4 py-3 text-sm text-text" />
                    <Pressable
                      disabled={updating}
                      onPress={() => {
                        if (!cancellationReason) {
                          Alert.alert('Required', 'Select a cancellation reason.');
                          return;
                        }
                        updateStatus('Cancelled', { cancellationReason, cancellationNotes: cancellationNotes.trim() });
                      }}
                      className="mt-4 h-12 items-center justify-center rounded-xl bg-danger"
                    >
                      <Text className="text-sm font-bold text-surface">{updating ? 'Saving...' : 'Cancel Order'}</Text>
                    </Pressable>
                  </View>
                ) : null}
              </ScrollView>
            </View>
          </KeyboardAvoidingView>
        </Modal>
      ) : null}
    </View>
  );
}
