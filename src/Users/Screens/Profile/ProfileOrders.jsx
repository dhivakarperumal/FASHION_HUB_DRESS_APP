import React from 'react';
import {
  ActivityIndicator,
  Image,
  Modal,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import BadgeCheckIcon from 'lucide-react-native/icons/badge-check';
import BoxIcon from 'lucide-react-native/icons/box';
import ChevronDownIcon from 'lucide-react-native/icons/chevron-down';
import CircleXIcon from 'lucide-react-native/icons/circle-x';
import CreditCardIcon from 'lucide-react-native/icons/credit-card';
import PackageCheckIcon from 'lucide-react-native/icons/package-check';
import TruckIcon from 'lucide-react-native/icons/truck';
import XIcon from 'lucide-react-native/icons/x';
import { colors } from '../../../theme/colors';
import { formatCheckoutCurrency } from '../../utils/checkoutPricing';
import { getProductImageUri } from '../../utils/catalog';

const TRACKING_STEPS = [
  'Order Placed',
  'Confirmed',
  'Processing',
  'Packed',
  'Shipped',
  'Delivered',
];

const STATUS_ICONS = {
  'Order Placed': PackageCheckIcon,
  Confirmed: BadgeCheckIcon,
  Processing: CreditCardIcon,
  Packed: PackageCheckIcon,
  Shipped: TruckIcon,
  Delivered: BoxIcon,
  Cancelled: CircleXIcon,
};

function getDisplayStatus(value) {
  switch (String(value || '').trim().toLowerCase()) {
    case 'pending':
    case 'new':
    case 'order placed':
      return 'Order Placed';
    case 'confirmed':
      return 'Confirmed';
    case 'processing':
    case 'tailoring':
      return 'Processing';
    case 'packed':
    case 'packing':
      return 'Packed';
    case 'shipped':
    case 'dispatched':
      return 'Shipped';
    case 'delivered':
    case 'completed':
      return 'Delivered';
    case 'cancelled':
    case 'canceled':
      return 'Cancelled';
    default:
      return String(value || 'Order Placed');
  }
}

function formatOrderDate(value) {
  if (!value) return 'Date unavailable';
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? 'Date unavailable'
    : date.toLocaleDateString(undefined, {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      });
}

function OrderDetail({ order }) {
  const items = Array.isArray(order.items) ? order.items : [];
  const address = Array.isArray(order.customers) ? order.customers[0] : null;
  const displayStatus = getDisplayStatus(order.status || order.order_status);
  const step = TRACKING_STEPS.indexOf(displayStatus);

  return (
    <View>
      {displayStatus !== 'Cancelled' ? (
        <View className="mb-4 rounded-xl bg-background px-3 py-4">
          <View className="flex-row items-center">
            {TRACKING_STEPS.map((label, index) => {
              const complete = step >= index;
              return (
                <View
                  key={label}
                  accessibilityLabel={`${label}${complete ? ', complete' : ', pending'}`}
                  className="flex-1 flex-row items-center"
                >
                  <View
                    className={`h-2.5 w-2.5 rounded-full ${
                      complete ? 'bg-primary' : 'bg-border'
                    }`}
                  />
                  {index < TRACKING_STEPS.length - 1 ? (
                    <View
                      className={`h-[2px] flex-1 ${
                        step > index ? 'bg-primary' : 'bg-border'
                      }`}
                    />
                  ) : null}
                </View>
              );
            })}
          </View>
          <View className="mt-2 flex-row justify-between">
            {TRACKING_STEPS.map((label, index) => (
              <Text
                key={label}
                numberOfLines={1}
                className={`w-[16.6%] text-center text-[8px] ${
                  index <= step ? 'font-bold text-primary' : 'text-muted'
                }`}
              >
                {label}
              </Text>
            ))}
          </View>
        </View>
      ) : (
        <Text className="mb-3 text-xs font-semibold text-danger">
          This order was cancelled.
        </Text>
      )}

      <View className="gap-2">
        <DetailRow
          label="Payment"
          value={`${order.payment_method || 'Payment'} · ${order.payment_status || 'Pending'}`}
        />
        {Number(order.discount_amount) > 0 ? (
          <DetailRow
            label={`Coupon${order.coupon_code ? ` (${order.coupon_code})` : ''}`}
            value={`−${formatCheckoutCurrency(order.discount_amount)}`}
          />
        ) : null}
        <DetailRow
          label="GST"
          value={formatCheckoutCurrency(order.gst_amount || 0)}
        />
        <DetailRow
          label="Delivery"
          value={formatCheckoutCurrency(order.delivery_charge || 0)}
        />
        <DetailRow
          label="Order total"
          value={formatCheckoutCurrency(order.total_amount || 0)}
        />
        {order.delivery_distance_km != null ? (
          <DetailRow
            label="Delivery distance"
            value={`${Number(order.delivery_distance_km).toFixed(1)} km`}
          />
        ) : null}
        {order.courier_name ? (
          <DetailRow
            label="Courier"
            value={`${order.courier_name}${order.courier_number ? ` · ${order.courier_number}` : ''}`}
          />
        ) : null}
      </View>

      {items.length ? (
        <View className="mt-4 gap-3">
          <Text className="text-xs font-extrabold uppercase tracking-wide text-primary-dark">
            Items in this order
          </Text>
          {items.map((item, index) => {
            const imageUri = getProductImageUri({
              image: item.images?.[0],
              images: item.images,
            });
            return (
              <View
                key={`${item.product_id || item.product_name}-${index}`}
                className="flex-row items-center rounded-xl bg-background p-2.5"
              >
                {imageUri ? (
                  <Image
                    source={{ uri: imageUri }}
                    className="h-14 w-12 rounded-lg bg-surface"
                    resizeMode="contain"
                    accessibilityLabel={item.product_name || 'Order item'}
                  />
                ) : (
                  <View className="h-14 w-12 items-center justify-center rounded-lg bg-surface">
                    <PackageCheckIcon color={colors.muted} size={16} />
                  </View>
                )}
                <View className="ml-3 min-w-0 flex-1">
                  <Text
                    numberOfLines={2}
                    className="text-xs font-bold text-text"
                  >
                    {item.product_name || 'Fashion item'}
                  </Text>
                  <Text className="mt-1 text-[10px] text-muted">
                    {[item.color, item.size].filter(Boolean).join(' · ')}
                    {` · Qty ${Number(item.quantity || 0)}`}
                  </Text>
                </View>
                <Text className="ml-2 text-xs font-bold text-primary">
                  {formatCheckoutCurrency(
                    Number(item.price || 0) * Number(item.quantity || 0),
                  )}
                </Text>
              </View>
            );
          })}
        </View>
      ) : null}

      {address ? (
        <View className="mt-4 rounded-xl border border-border p-3">
          <Text className="text-xs font-bold text-primary-dark">
            Delivery address
          </Text>
          <Text className="mt-1 text-xs leading-5 text-muted">
            {[
              address.name,
              address.street || address.address,
              address.city,
              address.state,
              address.country,
              address.pincode || address.pinCode,
            ]
              .filter(Boolean)
              .join(', ')}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

function DetailRow({ label, value }) {
  return (
    <View className="flex-row justify-between gap-3">
      <Text className="text-xs text-muted">{label}</Text>
      <Text className="flex-1 text-right text-xs font-semibold text-text">
        {value}
      </Text>
    </View>
  );
}

export default function ProfileOrders({
  orders,
  loading,
  error,
  onRetry,
  onNavigate,
  selectedOrderId,
  onSelectOrder,
}) {
  const selectedOrderEntry = orders.find(
    (order, index) =>
      String(order.id ?? order.order_no ?? index) === selectedOrderId,
  );
  const selectedOrderNumber = selectedOrderEntry
    ? selectedOrderEntry.order_no ||
      `Order ${selectedOrderEntry.id ?? orders.indexOf(selectedOrderEntry) + 1}`
    : '';

  if (loading) {
    return (
      <View className="min-h-44 items-center justify-center">
        <ActivityIndicator color={colors.primary} />
        <Text className="mt-3 text-sm font-bold text-primary">
          Loading orders...
        </Text>
        <Text className="mt-2 text-xs text-muted">
          Your recent purchases will appear here.
        </Text>
      </View>
    );
  }

  if (error) {
    return (
      <View className="rounded-xl border border-danger/20 bg-danger/5 p-4">
        <Text accessibilityRole="alert" className="text-sm text-danger">
          {error}
        </Text>
        <Pressable
          accessibilityRole="button"
          onPress={onRetry}
          className="mt-3 self-start"
        >
          <Text className="text-xs font-bold text-primary">Try again</Text>
        </Pressable>
      </View>
    );
  }

  if (!orders.length) {
    return (
      <View className="mt-4 items-center rounded-xl bg-background px-5 py-8">
        <PackageCheckIcon color={colors.primary} size={30} />
        <Text className="mt-3 text-sm font-bold text-primary-dark">
          No orders yet
        </Text>
        <Text className="mt-1 text-center text-xs leading-5 text-muted">
          Your purchases and their delivery updates will appear here.
        </Text>
        <Pressable
          accessibilityRole="button"
          onPress={() => onNavigate('Shop')}
          className="mt-4 min-h-10 items-center justify-center rounded-lg bg-primary px-4"
        >
          <Text className="text-xs font-bold text-surface">Start shopping</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <>
      <View className="mt-4 gap-3">
        {orders.map((order, index) => {
          const orderId = String(order.id ?? order.order_no ?? index);
          const orderNumber = order.order_no || `Order ${order.id ?? index + 1}`;
          const status = getDisplayStatus(order.status || order.order_status);
          const StatusIcon = STATUS_ICONS[status] || PackageCheckIcon;
          const itemCount = Array.isArray(order.items)
            ? order.items.reduce(
                (total, item) => total + Number(item.quantity || 0),
                0,
              )
            : 0;
          return (
            <View
              key={orderId}
              className="rounded-2xl border border-border bg-surface p-4"
            >
              <Pressable
                accessibilityRole="button"
                accessibilityHint="Opens order details."
                accessibilityState={{ selected: selectedOrderId === orderId }}
                onPress={() => onSelectOrder(orderId)}
                className="flex-row items-start"
              >
                <View className="h-10 w-10 items-center justify-center rounded-xl bg-primary/5">
                  <StatusIcon color={colors.primary} size={19} />
                </View>
                <View className="ml-3 min-w-0 flex-1">
                  <Text
                    numberOfLines={1}
                    className="text-sm font-extrabold text-primary-dark"
                  >
                    {orderNumber}
                  </Text>
                  <Text className="mt-1 text-[10px] text-muted">
                    {formatOrderDate(order.created_at)}
                    {itemCount ? ` · ${itemCount} ${itemCount === 1 ? 'item' : 'items'}` : ''}
                  </Text>
                </View>
                <View className="ml-2 items-end">
                  <Text
                    className={`rounded-full px-2.5 py-1 text-[9px] font-bold ${
                      status === 'Delivered'
                        ? 'bg-success/10 text-success'
                        : status === 'Cancelled'
                          ? 'bg-danger/10 text-danger'
                          : 'bg-primary/10 text-primary'
                    }`}
                  >
                    {status}
                  </Text>
                  <Text className="mt-2 text-xs font-extrabold text-primary-dark">
                    {formatCheckoutCurrency(order.total_amount || 0)}
                  </Text>
                </View>
                <View className="ml-1.5 mt-2.5">
                  <ChevronDownIcon color={colors.muted} size={16} />
                </View>
              </Pressable>
            </View>
          );
        })}
      </View>

      <Modal
        visible={Boolean(selectedOrderEntry)}
        transparent
        animationType="slide"
        statusBarTranslucent
        onRequestClose={() => onSelectOrder('')}
      >
        <View className="flex-1 justify-end bg-primary-dark/55">
          <View className="max-h-[92%] overflow-hidden rounded-t-2xl bg-surface">
            <View className="flex-row items-start justify-between border-b border-border px-4 py-4">
              <View className="min-w-0 flex-1">
                <Text className="text-[10px] font-extrabold uppercase tracking-[1.4px] text-primary">
                  Order details
                </Text>
                <Text
                  numberOfLines={1}
                  className="mt-1 font-serif text-xl font-extrabold text-primary-dark"
                >
                  {selectedOrderNumber}
                </Text>
                {selectedOrderEntry ? (
                  <Text className="mt-1 text-xs text-muted">
                    {formatOrderDate(selectedOrderEntry.created_at)}
                  </Text>
                ) : null}
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Close order details"
                onPress={() => onSelectOrder('')}
                className="ml-3 h-9 w-9 items-center justify-center rounded-full bg-background"
              >
                <XIcon color={colors.muted} size={18} />
              </Pressable>
            </View>
            <ScrollView
              contentContainerClassName="px-4 py-4"
              showsVerticalScrollIndicator={false}
            >
              {selectedOrderEntry ? (
                <OrderDetail order={selectedOrderEntry} />
              ) : null}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </>
  );
}

export { getDisplayStatus };

