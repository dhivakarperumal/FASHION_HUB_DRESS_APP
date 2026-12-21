import React, { useState } from 'react';
import {
  Pressable,
  Text,
  TextInput,
  View,
} from 'react-native';
import SearchIcon from 'lucide-react-native/icons/search';
import { colors } from '../../../theme/colors';
import { SkeletonBlock } from '../../Components/Skeleton';
import { showToast } from '../../Components/Toast';

export default function ProfileTrackOrder({
  orders,
  loading,
  error: ordersError,
  onRetry,
  onOrderFound,
}) {
  const [reference, setReference] = useState('');
  const [error, setError] = useState('');

  const searchOrder = () => {
    if (loading) return;
    if (ordersError) {
      const message = 'Load your orders before tracking one.';
      setError(message);
      showToast({ type: 'error', title: 'Orders unavailable', message });
      return;
    }
    const value = reference.trim();
    if (!value) {
      const message = 'Enter your order ID or order number.';
      setError(message);
      showToast({ type: 'warning', title: 'Enter order ID', message });
      return;
    }

    const normalized = value.toLowerCase();
    const order = orders.find(
      candidate =>
        String(candidate.id) === value ||
        String(candidate.order_no || '').trim().toLowerCase() === normalized,
    );
    if (!order) {
      const message = 'We could not find that order. Check the ID or order number.';
      setError(message);
      showToast({ type: 'error', title: 'Order not found', message });
      return;
    }

    setError('');
    showToast({
      type: 'success',
      title: 'Order found',
      message: order.order_no ? `Showing details for ${order.order_no}.` : 'Showing your order details.',
    });
    onOrderFound(order);
  };

  return (
    <View className="p-4">
      <View className="border-b border-border pb-4">
        <Text className="text-[10px] font-extrabold uppercase tracking-[1.4px] text-primary">
          Order tracking
        </Text>
        <Text className="mt-1 font-serif text-xl font-extrabold text-primary-dark">
          Find your order
        </Text>
        <Text className="mt-1 text-xs leading-5 text-muted">
          Enter an order ID or order number to view its latest status and
          delivery details.
        </Text>
      </View>

      {loading ? (
        <View
          accessibilityRole="progressbar"
          accessibilityLabel="Loading order tracking"
          className="mt-5"
        >
          <SkeletonBlock className="h-3 w-36" />
          <SkeletonBlock className="mt-2 h-11 w-full rounded-xl" />
          <SkeletonBlock className="mt-3 h-11 w-full rounded-xl" />
        </View>
      ) : (
      <View className="mt-5">
        <Text className="text-xs font-bold text-primary-dark">
          Order ID or order number
        </Text>
        <TextInput
          accessibilityLabel="Order ID or order number"
          value={reference}
          onChangeText={value => {
            setReference(value);
            setError('');
          }}
          placeholder="e.g. 123 or FH-OR-0001"
          placeholderTextColor={colors.muted}
          autoCapitalize="characters"
          autoCorrect={false}
          returnKeyType="search"
          onSubmitEditing={searchOrder}
          className="mt-1 min-h-11 rounded-xl border border-border bg-surface px-3 text-sm text-text"
        />
        <Pressable
          accessibilityRole="button"
          onPress={searchOrder}
          className="mt-3 min-h-11 flex-row items-center justify-center rounded-xl bg-primary px-4"
        >
          <SearchIcon color="#FFFFFF" size={16} />
          <Text className="ml-2 text-xs font-bold text-surface">Track order</Text>
        </Pressable>

        {error ? (
          <Text accessibilityRole="alert" className="mt-3 text-xs text-danger">
            {error}
          </Text>
        ) : null}
        {ordersError ? (
          <View className="mt-3 rounded-xl border border-danger/20 bg-danger/5 p-3">
            <Text accessibilityRole="alert" className="text-xs text-danger">
              {ordersError}
            </Text>
            <Pressable
              accessibilityRole="button"
              onPress={onRetry}
              className="mt-2 self-start"
            >
              <Text className="text-xs font-bold text-primary">
                Retry loading orders
              </Text>
            </Pressable>
          </View>
        ) : !loading && orders.length === 0 ? (
          <Text className="mt-3 text-xs text-muted">
            No orders are available to track yet.
          </Text>
        ) : null}

        {orders.length ? (
          <Text className="mt-3 text-[10px] leading-4 text-muted">
            Current status: {orders.length === 1 ? '1 order loaded' : `${orders.length} orders loaded`}.
            Enter the number shown in your order confirmation.
          </Text>
        ) : null}
      </View>
      )}
    </View>
  );
}
