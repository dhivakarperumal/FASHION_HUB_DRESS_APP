import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import api from '../../api';
import { colors } from '../../theme/colors';
import { formatPrice } from '../utils/catalog';

export default function Orders({ onNavigate }) {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    let active = true;

    api.get('/orders/my')
      .then(({ data }) => {
        if (!Array.isArray(data)) {
          throw new TypeError('The orders response must be a list.');
        }
        if (active) setOrders(data);
      })
      .catch((requestError) => {
        if (active) setError(requestError?.message || 'Could not load your orders.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [retryKey]);

  return (
    <ScrollView
      className="flex-1"
      contentContainerClassName="px-4 pb-28 pt-5"
      showsVerticalScrollIndicator={false}
    >
      <Text className="text-2xl font-extrabold text-primary">My Orders</Text>
      <Text className="mt-1 text-sm text-muted">Track your Fashion Hub purchases.</Text>

      {loading ? (
        <View className="min-h-48 items-center justify-center">
          <ActivityIndicator color={colors.primary} />
          <Text className="mt-3 text-xs text-muted">Loading your orders...</Text>
        </View>
      ) : error ? (
        <View className="mt-5 rounded-2xl border border-danger/20 bg-surface p-5">
          <Text accessibilityRole="alert" className="text-sm text-danger">{error}</Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              setLoading(true);
              setError('');
              setRetryKey((current) => current + 1);
            }}
            className="mt-3 self-start"
          >
            <Text className="text-sm font-bold text-primary">Try again</Text>
          </Pressable>
        </View>
      ) : orders.length ? (
        <View className="mt-5 gap-3">
          {orders.map((order, index) => {
            const orderId = order.id ?? order.order_id ?? order.order_no ?? index;
            const orderNumber = order.order_no || order.order_number || `Order ${orderId}`;
            const amount = order.total_amount ?? order.total ?? order.grand_total ?? order.sub_total;
            return (
              <View
                key={orderId}
                className="rounded-2xl border border-border bg-surface p-4"
              >
                <View className="flex-row items-start justify-between">
                  <View className="flex-1">
                    <Text className="text-sm font-extrabold text-text">{orderNumber}</Text>
                    <Text className="mt-1 text-xs text-muted">
                      {formatOrderDate(order.created_at || order.order_date)}
                    </Text>
                  </View>
                  <Text className="ml-3 text-xs font-bold text-primary">
                    {order.status || 'Order placed'}
                  </Text>
                </View>
                {amount != null ? (
                  <Text className="mt-3 text-sm font-bold text-text">
                    Total: {formatPrice(amount)}
                  </Text>
                ) : null}
              </View>
            );
          })}
        </View>
      ) : (
        <View className="mt-6 items-center rounded-2xl bg-surface px-5 py-8">
          <Text className="text-base font-bold text-text">No orders yet</Text>
          <Text className="mt-2 text-center text-sm leading-5 text-muted">
            Your orders will appear here after you shop with us.
          </Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => onNavigate('Shop')}
            className="mt-5 min-h-11 items-center justify-center rounded-full bg-primary px-5"
          >
            <Text className="text-sm font-bold text-surface">Start shopping</Text>
          </Pressable>
        </View>
      )}
    </ScrollView>
  );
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
