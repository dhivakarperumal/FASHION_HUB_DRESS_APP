import React from 'react';
import {
  Image,
  Modal,
  Pressable,
  ScrollView,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import BadgeCheckIcon from 'lucide-react-native/icons/badge-check';
import BoxIcon from 'lucide-react-native/icons/box';
import CalendarDaysIcon from 'lucide-react-native/icons/calendar-days';
import ChevronDownIcon from 'lucide-react-native/icons/chevron-down';
import CircleXIcon from 'lucide-react-native/icons/circle-x';
import CreditCardIcon from 'lucide-react-native/icons/credit-card';
import MapPinIcon from 'lucide-react-native/icons/map-pin';
import PackageCheckIcon from 'lucide-react-native/icons/package-check';
import ShoppingBagIcon from 'lucide-react-native/icons/shopping-bag';
import TruckIcon from 'lucide-react-native/icons/truck';
import UserRoundIcon from 'lucide-react-native/icons/user-round';
import XIcon from 'lucide-react-native/icons/x';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../../../theme/colors';
import { formatCheckoutCurrency } from '../../utils/checkoutPricing';
import { getProductImageUri } from '../../utils/catalog';
import { ItemListSkeleton } from '../../Components/Skeleton';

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
  switch (
    String(value || '')
      .trim()
      .toLowerCase()
  ) {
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

function addBusinessDays(value, businessDays) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;

  date.setHours(0, 0, 0, 0);
  let remainingDays = businessDays;
  while (remainingDays > 0) {
    date.setDate(date.getDate() + 1);
    if (date.getDay() !== 0 && date.getDay() !== 6) remainingDays -= 1;
  }
  return date;
}

function formatDeliveryWindow(value) {
  const earliest = addBusinessDays(value, 3);
  const latest = addBusinessDays(value, 5);
  if (!earliest || !latest) return '';

  const options = {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  };
  return `${earliest.toLocaleDateString(
    undefined,
    options,
  )} – ${latest.toLocaleDateString(undefined, options)}`;
}

function OrderDetail({ order }) {
  const items = Array.isArray(order.items) ? order.items : [];
  const address = Array.isArray(order.customers) ? order.customers[0] : null;
  const displayStatus = getDisplayStatus(order.status || order.order_status);
  const step = TRACKING_STEPS.indexOf(displayStatus);
  const itemCount = items.reduce(
    (total, item) => total + Number(item.quantity || 0),
    0,
  );
  const itemHeading = `Items (${itemCount})`;
  const subtotal =
    order.sub_total == null
      ? items.reduce(
          (total, item) =>
            total + Number(item.price || 0) * Number(item.quantity || 0),
          0,
        )
      : Number(order.sub_total);
  const discount = Number(order.discount_amount || 0);
  const deliveryCharge = Number(order.delivery_charge || 0);
  const deliveryDistance =
    order.delivery_distance_km == null
      ? null
      : Number(order.delivery_distance_km);
  const taxIncluded = order.tax_mode === 'Tax Inclusive';
  const deliveryWindow =
    displayStatus === 'Delivered' || displayStatus === 'Cancelled'
      ? ''
      : formatDeliveryWindow(order.created_at);
  const deliveryAddress = address
    ? [
        address.address || address.street,
        address.city,
        address.district,
        address.state,
        address.pincode || address.pinCode,
      ]
        .filter(Boolean)
        .join(', ')
    : '';

  return (
    <View className="gap-4">
      <View className="rounded-xl border border-border bg-[#FFF4EF] p-3">
        <DetailRow
          icon={CalendarDaysIcon}
          label="Placed on"
          value={formatOrderDate(order.created_at)}
        />
        <View className="my-2 border-t border-border" />
        <DetailRow
          icon={CreditCardIcon}
          label="Payment method"
          value={`${order.payment_method || 'Not specified'} · ${
            order.payment_status || 'Pending'
          }`}
        />
      </View>

      {deliveryWindow ? (
        <View className="flex-row rounded-xl border border-secondary/40 bg-[#FFFAF2] p-3">
          <TruckIcon color={colors.primary} size={19} />
          <View className="ml-3 flex-1">
            <Text className="text-[10px] font-semibold text-muted">
              Estimated delivery
            </Text>
            <Text className="mt-0.5 text-xs font-bold text-primary-dark">
              {deliveryWindow}
            </Text>
            <Text className="mt-1 text-[10px] leading-4 text-muted">
              Usually within 3–5 working days. Delivery timing may vary by
              courier.
            </Text>
          </View>
        </View>
      ) : null}

      <View className="rounded-xl border border-border bg-background px-3 py-4">
        <View className="mb-3 flex-row items-center justify-between gap-2">
          <View className="flex-row items-center">
            <TruckIcon color={colors['primary-dark']} size={16} />
            <Text className="ml-2 text-sm font-bold text-primary-dark">
              Order Tracking
            </Text>
          </View>
          <Text className="rounded-full bg-primary/10 px-2.5 py-1 text-[9px] font-bold text-primary-dark">
            Current: {displayStatus}
          </Text>
        </View>
        {displayStatus !== 'Cancelled' ? (
          <>
            <View className="flex-row items-center">
              {TRACKING_STEPS.map((label, index) => {
                const complete = step >= index;
                return (
                  <View
                    key={label}
                    accessibilityLabel={`${label}${
                      complete ? ', complete' : ', pending'
                    }`}
                    className="flex-1 flex-row items-center"
                  >
                    <View
                      className={`h-6 w-6 items-center justify-center rounded-full border ${
                        complete
                          ? 'border-primary bg-primary'
                          : 'border-primary/40 bg-surface'
                      }`}
                    >
                      <Text
                        className={`text-[9px] font-bold ${
                          complete ? 'text-surface' : 'text-primary'
                        }`}
                      >
                        {index + 1}
                      </Text>
                    </View>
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
          </>
        ) : (
          <Text className="text-xs font-semibold text-danger">
            This order was cancelled.
          </Text>
        )}
        {order.cancellation_reason || order.cancellation_notes ? (
          <Text className="mt-2 text-xs leading-4 text-muted">
            {order.cancellation_reason || order.cancellation_notes}
          </Text>
        ) : null}
      </View>

      <View className="rounded-xl border border-border bg-surface p-3">
        <View className="mb-3 flex-row items-center">
          <UserRoundIcon color={colors['primary-dark']} size={16} />
          <Text className="ml-2 text-sm font-bold text-primary-dark">
            Customer Details
          </Text>
        </View>
        <View className="gap-2">
          <DetailRow
            label="Full name"
            value={address?.name || order.customer_name || 'Not provided'}
          />
          <DetailRow
            label="Email address"
            value={address?.email || 'Not provided'}
          />
          <DetailRow
            label="Phone number"
            value={address?.phone || order.customer_phone || 'Not provided'}
          />
        </View>
      </View>

      <View className="rounded-xl border border-border bg-surface p-3">
        <View className="mb-2 flex-row items-center">
          <MapPinIcon color={colors['primary-dark']} size={16} />
          <Text className="ml-2 text-sm font-bold text-primary-dark">
            Delivery Address
          </Text>
        </View>
        <Text className="text-xs leading-5 text-text">
          {deliveryAddress || 'No delivery address is available.'}
        </Text>
      </View>

      <View className="rounded-xl border border-border bg-surface p-3">
        <View className="mb-2 flex-row items-center">
          <TruckIcon color={colors['primary-dark']} size={16} />
          <Text className="ml-2 text-sm font-bold text-primary-dark">
            Shipment Details
          </Text>
        </View>
        <View className="gap-2">
          <DetailRow label="Order status" value={displayStatus} />
          {order.courier_name ? (
            <DetailRow label="Courier name" value={order.courier_name} />
          ) : null}
          {order.courier_number ? (
            <DetailRow label="Tracking ID" value={order.courier_number} />
          ) : null}
          {deliveryDistance != null && Number.isFinite(deliveryDistance) ? (
            <DetailRow
              label="Delivery distance"
              value={`${deliveryDistance.toFixed(2)} km`}
            />
          ) : null}
          {!order.courier_name && !order.courier_number ? (
            <Text className="text-xs text-muted">
              Tracking details will appear here when available.
            </Text>
          ) : null}
        </View>
      </View>

      <View className="rounded-xl border border-border bg-surface p-3">
        <View className="mb-3 flex-row items-center">
          <CreditCardIcon color={colors['primary-dark']} size={16} />
          <Text className="ml-2 text-sm font-bold text-primary-dark">
            Payment Summary
          </Text>
        </View>
        <View className="gap-2">
          <DetailRow
            label="Subtotal"
            value={formatCheckoutCurrency(subtotal)}
          />
          <DetailRow
            label="Coupon applied"
            value={
              order.coupon_code ||
              order.coupon_name ||
              (order.coupon_id
                ? 'Applied'
                : discount > 0
                ? 'Discount applied'
                : 'None')
            }
          />
          {discount > 0 ? (
            <DetailRow
              label="Coupon discount"
              value={`−${formatCheckoutCurrency(discount)}`}
            />
          ) : null}
          <DetailRow
            label="Subtotal after coupon"
            value={formatCheckoutCurrency(Math.max(0, subtotal - discount))}
          />
          <DetailRow
            label={`GST (${Number(order.gst_rate || 0)}%, ${
              taxIncluded ? 'Tax Inclusive' : 'Tax Exclusive'
            })`}
            value={formatCheckoutCurrency(order.gst_amount || 0)}
          />
          {order.delivery_base_charge != null ? (
            <DetailRow
              label="Base delivery"
              value={
                order.free_delivery && Number(order.delivery_base_charge) === 0
                  ? 'Waived'
                  : formatCheckoutCurrency(order.delivery_base_charge)
              }
            />
          ) : null}
          {order.delivery_distance_charge != null ? (
            <DetailRow
              label={
                deliveryDistance != null
                  ? `Distance charge (${deliveryDistance.toFixed(2)} km)`
                  : 'Distance charge'
              }
              value={
                order.free_delivery &&
                Number(order.delivery_distance_charge) === 0
                  ? 'Waived'
                  : formatCheckoutCurrency(order.delivery_distance_charge)
              }
            />
          ) : null}
          {order.delivery_express_charge != null || order.express_delivery ? (
            <DetailRow
              label="Express delivery"
              value={
                order.free_delivery &&
                Number(order.delivery_express_charge || 0) === 0
                  ? 'Waived'
                  : formatCheckoutCurrency(order.delivery_express_charge || 0)
              }
            />
          ) : null}
          <DetailRow
            label="Delivery total"
            value={
              deliveryCharge === 0
                ? 'Free'
                : formatCheckoutCurrency(deliveryCharge)
            }
          />
          <View className="rounded-lg bg-primary/10 px-2.5 py-2">
            <DetailRow
              label="Order total"
              value={formatCheckoutCurrency(order.total_amount || 0)}
              emphasized
            />
          </View>
        </View>
      </View>

      {items.length ? (
        <View className="gap-3">
          <View className="flex-row items-center">
            <ShoppingBagIcon color={colors['primary-dark']} size={16} />
            <Text className="ml-2 text-sm font-bold text-primary-dark">
              {itemHeading}
            </Text>
          </View>
          {items.map((item, index) => {
            const imageUri = getProductImageUri({
              image: item.images?.[0],
              images: item.images,
            });
            const quantity = Number(item.quantity || 0);
            const unitPrice = Number(item.price || 0);
            return (
              <View
                key={`${item.product_id || item.product_name}-${index}`}
                className="flex-row items-center rounded-xl border border-border bg-background p-2.5"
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
                    {` · Qty ${quantity}`}
                  </Text>
                  <Text className="mt-1 text-[10px] text-muted">
                    {quantity} × {formatCheckoutCurrency(unitPrice)} ={' '}
                    {formatCheckoutCurrency(quantity * unitPrice)}
                  </Text>
                </View>
                <Text className="ml-2 text-xs font-extrabold text-primary-dark">
                  {formatCheckoutCurrency(quantity * unitPrice)}
                </Text>
              </View>
            );
          })}
        </View>
      ) : (
        <View className="rounded-xl border border-border bg-surface p-3">
          <View className="mb-2 flex-row items-center">
            <ShoppingBagIcon color={colors['primary-dark']} size={16} />
            <Text className="ml-2 text-sm font-bold text-primary-dark">
              Items (0)
            </Text>
          </View>
          <Text className="text-xs text-muted">
            No item details are available for this order.
          </Text>
        </View>
      )}
    </View>
  );
}

function DetailRow({ icon: Icon, label, value, emphasized = false }) {
  return (
    <View className="flex-row items-start justify-between gap-3">
      <View className="flex-row items-center">
        {Icon ? <Icon color={colors.primary} size={15} /> : null}
        <Text
          className={`${Icon ? 'ml-2' : ''} text-xs ${
            emphasized ? 'font-bold text-primary-dark' : 'text-muted'
          }`}
        >
          {label}
        </Text>
      </View>
      <Text
        className={`min-w-0 flex-1 text-right text-xs ${
          emphasized
            ? 'font-extrabold text-primary-dark'
            : 'font-semibold text-text'
        }`}
      >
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
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();
  const sheetHeight = Math.max(
    0,
    Math.min(
      windowHeight * 0.92,
      windowHeight - insets.top - insets.bottom - 24,
    ),
  );
  const selectedOrderEntry = orders.find(
    (order, index) =>
      String(order.id ?? order.order_no ?? index) === selectedOrderId,
  );
  if (loading) {
    return <ItemListSkeleton count={2} className="mt-4" />;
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
          const orderNumber =
            order.order_no || `Order ${order.id ?? index + 1}`;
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
                    {itemCount
                      ? ` · ${itemCount} ${itemCount === 1 ? 'item' : 'items'}`
                      : ''}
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
              <View className="min-w-0 flex-1 flex-row items-center">
                <View className="h-10 w-10 items-center justify-center rounded-full border border-surface/30 bg-surface/10">
                  <ShoppingBagIcon color="#FFFFFF" size={18} />
                </View>
                <View className="ml-3 min-w-0 flex-1">
                  <Text
                    numberOfLines={1}
                    className="text-[9px] font-extrabold uppercase tracking-[1.2px] text-surface/75"
                  >
                    Order #
                    {selectedOrderEntry?.order_no || selectedOrderEntry?.id}
                  </Text>
                  <Text className="font-serif text-lg font-extrabold text-surface">
                    Order Details
                  </Text>
                </View>
              </View>
              <View className="ml-2 flex-row items-center">
                {selectedOrderEntry ? (
                  <Text className="rounded-full bg-surface px-2.5 py-1 text-[9px] font-bold text-primary">
                    {getDisplayStatus(
                      selectedOrderEntry.status ||
                        selectedOrderEntry.order_status,
                    )}
                  </Text>
                ) : null}
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Close order details"
                  onPress={() => onSelectOrder('')}
                  className="ml-2 h-9 w-9 items-center justify-center rounded-full active:bg-surface/10"
                >
                  <XIcon color="#FFFFFF" size={19} />
                </Pressable>
              </View>
            </View>
            <ScrollView
              className="flex-1"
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
