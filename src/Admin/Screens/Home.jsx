import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  AppState,
  Image,
  Pressable,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import ActivityIcon from 'lucide-react-native/icons/activity';
import ArrowUpRightIcon from 'lucide-react-native/icons/arrow-up-right';
import CalendarDaysIcon from 'lucide-react-native/icons/calendar-days';
import ChartNoAxesColumnIncreasingIcon from 'lucide-react-native/icons/chart-no-axes-column-increasing';
import CheckCircle2Icon from 'lucide-react-native/icons/circle-check';
import ChevronRightIcon from 'lucide-react-native/icons/chevron-right';
import ClipboardListIcon from 'lucide-react-native/icons/clipboard-list';
import PackageIcon from 'lucide-react-native/icons/package';
import ReceiptTextIcon from 'lucide-react-native/icons/receipt-text';
import RefreshCwIcon from 'lucide-react-native/icons/refresh-cw';
import ShirtIcon from 'lucide-react-native/icons/shirt';
import ShoppingBagIcon from 'lucide-react-native/icons/shopping-bag';
import TagsIcon from 'lucide-react-native/icons/tags';
import TriangleAlertIcon from 'lucide-react-native/icons/triangle-alert';
import UsersIcon from 'lucide-react-native/icons/users';
import api, { API_BASE_URL } from '../../api';
import { colors } from '../../theme/colors';

const STATUS_ITEMS = [
  { key: 'Pending', color: colors.accent, className: 'bg-accent' },
  { key: 'Processing', color: colors.secondary, className: 'bg-secondary' },
  { key: 'Shipped', color: colors.info, className: 'bg-info' },
  { key: 'Delivered', color: colors.success, className: 'bg-success' },
  { key: 'Cancelled', color: colors.danger, className: 'bg-danger' },
];

const FILTERS = [
  { id: 'all', label: 'All time' },
  { id: 'today', label: 'Today' },
  { id: 'last7days', label: '7 days' },
  { id: 'last30days', label: '30 days' },
];

const STAT_CARDS = [
  { id: 'total_customers', label: 'Total Customers', description: 'Registered shoppers', Icon: UsersIcon, color: colors.secondary, iconClass: 'bg-secondary/10', borderClass: 'border-t-secondary', route: 'Customers' },
  { id: 'total_products', label: 'Total Dresses', description: 'Styles in catalog', Icon: ShirtIcon, color: colors.info, iconClass: 'bg-info/10', borderClass: 'border-t-info', route: 'Products' },
  { id: 'today_sales', label: "Today's Sales", description: 'Billing and orders today', Icon: ReceiptTextIcon, color: colors.success, iconClass: 'bg-success/10', borderClass: 'border-t-success', route: 'Billing' },
  { id: 'dress_stock_value', label: 'Dress Stock Value', description: 'Live inventory value', Icon: ShoppingBagIcon, color: colors.warning, iconClass: 'bg-warning/10', borderClass: 'border-t-warning', route: 'Products' },
  { id: 'active_orders', label: 'Active Orders', description: 'Pending and in progress', Icon: ClipboardListIcon, color: colors.secondary, iconClass: 'bg-secondary/10', borderClass: 'border-t-secondary', route: 'Orders' },
  { id: 'total_categories', label: 'Dress Categories', description: 'Active collections', Icon: TagsIcon, color: '#7044A5', iconClass: 'bg-[#7044A5]/10', borderClass: 'border-t-[#7044A5]', route: 'Categories' },
  { id: 'completed_orders', label: 'Completed Orders', description: 'Delivered dress orders', Icon: CheckCircle2Icon, color: colors.info, iconClass: 'bg-info/10', borderClass: 'border-t-info', route: 'Orders' },
  { id: 'low_stock_products', label: 'Low Stock Dresses', description: 'At or below 10 units', Icon: TriangleAlertIcon, color: colors.danger, iconClass: 'bg-danger/10', borderClass: 'border-t-danger', route: 'Products' },
];

const QUICK_ACTIONS = [
  { label: 'Add Dress', description: 'Create a product listing', route: 'AddProduct', Icon: ShirtIcon, color: colors.primary, className: 'bg-primary' },
  { label: 'All Dresses', description: 'Browse your catalog', route: 'Products', Icon: PackageIcon, color: colors.info, className: 'bg-info' },
  { label: 'New Orders', description: 'Review incoming orders', route: 'Orders', Icon: ClipboardListIcon, color: colors.secondary, className: 'bg-secondary' },
  { label: 'New Bill', description: 'Create a customer bill', route: 'Billing', Icon: ReceiptTextIcon, color: colors.success, className: 'bg-success' },
  { label: 'Categories', description: 'Manage collections', route: 'Categories', Icon: TagsIcon, color: '#7044A5', className: 'bg-[#7044A5]' },
  { label: 'Customers', description: 'View your shoppers', route: 'Customers', Icon: UsersIcon, color: colors.warning, className: 'bg-warning' },
];

const EMPTY_STATUS_COUNTS = {
  Pending: 0,
  Processing: 0,
  Shipped: 0,
  Delivered: 0,
  Cancelled: 0,
};

function localDateString(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getDateParams(preset) {
  if (preset === 'all') {
    return { datePreset: 'all', startDate: '', endDate: '' };
  }

  const endDate = new Date();
  const startDate = new Date(endDate);
  if (preset === 'last7days') startDate.setDate(startDate.getDate() - 6);
  else if (preset === 'last30days') startDate.setDate(startDate.getDate() - 29);

  return {
    datePreset: preset,
    startDate: localDateString(startDate),
    endDate: localDateString(endDate),
  };
}

function formatCurrency(value) {
  const amount = Number(value);
  return `₹${(Number.isFinite(amount) ? amount : 0).toLocaleString('en-IN', {
    maximumFractionDigits: 0,
  })}`;
}

function compactCurrency(value) {
  const amount = Number(value) || 0;
  if (amount === 0) return '₹0';
  if (amount >= 100000) return `₹${(amount / 100000).toFixed(amount % 100000 === 0 ? 0 : 1)}L`;
  if (amount >= 1000) return `₹${(amount / 1000).toFixed(amount >= 10000 || amount % 1000 === 0 ? 0 : 1)}K`;
  return `₹${Math.round(amount)}`;
}

function getImageUri(image) {
  if (!image) return null;
  if (/^(https?:|data:|file:|content:)/i.test(image)) return image;
  const origin = API_BASE_URL.replace(/\/api\/?$/i, '');
  return `${origin}/${String(image).replace(/^\/+/, '')}`;
}

function getStatusClasses(status) {
  switch (status) {
    case 'Delivered':
    case 'Completed':
      return 'bg-success/10 text-success';
    case 'Processing':
      return 'bg-secondary/10 text-secondary';
    case 'Shipped':
      return 'bg-info/10 text-info';
    case 'Cancelled':
      return 'bg-danger/10 text-danger';
    default:
      return 'bg-accent/15 text-primary-dark';
  }
}

export default function Home({ onNavigate }) {
  const { width } = useWindowDimensions();
  const [dashboardData, setDashboardData] = useState(null);
  const [datePreset, setDatePreset] = useState('all');
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [hasError, setHasError] = useState(false);
  const requestId = useRef(0);
  const hasLoaded = useRef(false);
  const dateParams = useMemo(() => getDateParams(datePreset), [datePreset]);
  const columns = width >= 980 ? 4 : width >= 600 ? 2 : 1;
  const wideLayout = width >= 900;
  const statWidthClass = columns === 4
    ? 'w-[23.8%]'
    : columns === 2
      ? 'w-[48.5%]'
      : 'w-full';
  const quickActionWidthClass = columns >= 2 ? 'w-[48.5%]' : 'w-full';

  const fetchDashboardData = useCallback(async () => {
    const currentRequestId = ++requestId.current;
    if (!hasLoaded.current) setIsLoading(true);

    try {
      const response = await api.get('/dashboard', { params: dateParams });
      if (!response.data || !Array.isArray(response.data.stats)) {
        throw new Error('Dashboard response did not include metrics.');
      }
      if (currentRequestId !== requestId.current) return;

      setDashboardData(response.data);
      setHasError(false);
    } catch (error) {
      if (currentRequestId !== requestId.current) return;
      setHasError(true);
      console.error('Failed to load dashboard data:', error);
    } finally {
      if (currentRequestId === requestId.current) {
        hasLoaded.current = true;
        setIsLoading(false);
      }
    }
  }, [dateParams]);

  useEffect(() => {
    fetchDashboardData();
    const refreshInterval = setInterval(() => {
      if (AppState.currentState === 'active') fetchDashboardData();
    }, 30000);
    const appStateSubscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') fetchDashboardData();
    });

    return () => {
      requestId.current += 1;
      clearInterval(refreshInterval);
      appStateSubscription.remove();
    };
  }, [fetchDashboardData]);

  const refreshNow = async () => {
    setIsRefreshing(true);
    try {
      await fetchDashboardData();
    } finally {
      setIsRefreshing(false);
    }
  };

  const stats = dashboardData?.stats || [];
  const revenueTrends = Array.isArray(dashboardData?.revenueTrends)
    ? dashboardData.revenueTrends
    : [];
  const recentOrders = Array.isArray(dashboardData?.recentOrders)
    ? dashboardData.recentOrders
    : [];
  const topProducts = Array.isArray(dashboardData?.topProducts)
    ? dashboardData.topProducts
    : [];
  const orderStatusCounts = dashboardData?.orderStatusCounts || EMPTY_STATUS_COUNTS;
  const orderStatusTotal = STATUS_ITEMS.reduce(
    (total, item) => total + (Number(orderStatusCounts[item.key]) || 0),
    0,
  );
  const revenueTotal = revenueTrends.reduce(
    (total, item) => total + (Number(item.revenue) || 0),
    0,
  );
  const averageRevenue = revenueTrends.length ? revenueTotal / revenueTrends.length : 0;
  const peakRevenue = revenueTrends.reduce(
    (peak, item) => (Number(item.revenue) > Number(peak?.revenue) ? item : peak),
    null,
  );
  const maxRevenue = Math.max(
    1,
    ...revenueTrends.map((item) => Number(item.revenue) || 0),
  );
  const dateLabel = new Intl.DateTimeFormat('en-IN', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date());

  return (
    <View className="w-full gap-4 pb-6">
      <View className="min-h-[66px] flex-row items-center gap-2.5 rounded-2xl border border-border bg-surface px-3 py-2.5">
        <View className="h-10 w-10 items-center justify-center rounded-xl bg-primary">
          <ActivityIcon color={colors.surface} size={19} />
        </View>
        <View className="min-w-[85px] flex-1">
          <Text className="text-[10px] font-extrabold tracking-[1.1px] text-primary">STUDIO PULSE</Text>
          <Text className="mt-[3px] text-[10px] text-muted">Live snapshot of your boutique</Text>
        </View>
        <View className="items-end gap-1.5">
          <View className={`flex-row items-center gap-[5px] rounded-full px-2 py-[5px] ${hasError ? 'bg-danger' : 'bg-primary'}`}>
            <View className={`h-1.5 w-1.5 rounded-full ${hasError ? 'bg-white' : 'bg-[#C6F6D5]'}`} />
            <Text className="text-[9px] font-bold text-surface">
              {hasError ? 'Connection issue' : 'Auto-refresh · 30s'}
            </Text>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Refresh dashboard data"
            disabled={isRefreshing}
            onPress={refreshNow}
            className="min-h-[30px] flex-row items-center justify-center gap-1.5 rounded-lg bg-primary-dark px-2.5 active:opacity-70 disabled:opacity-70"
          >
            {isRefreshing ? (
              <ActivityIndicator color={colors.surface} size="small" />
            ) : (
              <RefreshCwIcon color={colors.surface} size={15} />
            )}
            <Text className="text-[10px] font-bold text-surface">Refresh</Text>
          </Pressable>
        </View>
      </View>

      {hasError ? (
        <View accessibilityRole="alert" className="flex-row items-center gap-2.5 rounded-xl bg-danger/10 p-3">
          <TriangleAlertIcon color={colors.danger} size={17} />
          <Text className="flex-1 text-xs leading-[17px] text-danger">
            {dashboardData
              ? 'Could not refresh right now. Showing the last loaded data.'
              : 'Dashboard data is unavailable. Check your connection and try again.'}
          </Text>
        </View>
      ) : null}

      <View className="min-h-[190px] flex-row items-center overflow-hidden rounded-[20px] bg-primary-dark px-5 py-[22px]">
        <View className="z-10 flex-1">
          <View className="flex-row items-center gap-1.5 self-start rounded-full bg-white/10 px-[9px] py-[5px]">
            <ShirtIcon color={colors.accent} size={13} />
            <Text className="text-[8px] font-extrabold tracking-[1px] text-accent">DRESS STUDIO ADMIN</Text>
          </View>
          <Text className="mt-[13px] text-[13px] font-semibold text-[#E0EEE9]">Welcome to</Text>
          <Text className="mt-0.5 text-[30px] font-extrabold tracking-[-0.5px] text-white">Fashion Hub</Text>
          <Text className="mt-[5px] max-w-[285px] text-xs leading-[18px] text-[#D4E5DF]">
            Your boutique catalog, custom orders and billing studio.
          </Text>
          <Text className="mt-[13px] text-[8px] font-extrabold tracking-[1.2px] text-accent">
            STYLE  ·  CRAFT  ·  ELEGANCE
          </Text>
        </View>
        <View className="absolute -bottom-[78px] -right-11 h-[220px] w-[220px] rounded-full border-[26px] border-accent/20" />
        <View className="ml-2 h-[68px] w-[68px] items-center justify-center rounded-[22px] bg-white/10">
          <ShirtIcon color={colors.surface} size={40} strokeWidth={1.5} />
        </View>
      </View>

      <View className="flex-row items-center gap-[11px]">
        <View className="h-[42px] w-[42px] items-center justify-center rounded-[14px] bg-primary">
          <ChartNoAxesColumnIncreasingIcon color={colors.surface} size={18} />
        </View>
        <View className="flex-1">
          <Text className="text-[9px] font-extrabold tracking-[1.1px] text-secondary">LIVE BOUTIQUE OVERVIEW</Text>
          <Text className="mt-[3px] text-base font-extrabold text-text">Dress studio at a glance</Text>
        </View>
        <View className="flex-row items-center gap-1.5 rounded-xl bg-accent/15 px-[9px] py-[7px]">
          <Text className="text-xs font-black text-primary-dark">08</Text>
          <Text className="text-[9px] font-bold text-text">metrics</Text>
        </View>
      </View>

      <View className="flex-row flex-wrap justify-between gap-2.5">
        {STAT_CARDS.map((card) => {
          const liveStat = stats.find((stat) => stat.id === card.id);
          const Icon = card.Icon;
          const value = liveStat?.value ?? (
            isLoading ? 'Loading…' : hasError ? 'Unavailable' : '—'
          );
          return (
            <Pressable
              key={card.id}
              accessibilityRole="button"
              onPress={() => onNavigate?.(card.route)}
              className={`min-h-36 rounded-2xl border border-t-[3px] border-border bg-surface p-[13px] active:opacity-70 ${statWidthClass} ${card.borderClass}`}
            >
              <View className="flex-row items-center justify-between">
                <View className={`h-[38px] w-[38px] items-center justify-center rounded-xl ${card.iconClass}`}>
                  <Icon color={card.color} size={19} />
                </View>
                <ChevronRightIcon color={colors.muted} size={18} />
              </View>
              <Text numberOfLines={1} className="mt-3 text-[10px] font-extrabold tracking-[0.35px] text-muted">
                {liveStat?.label || card.label}
              </Text>
              <Text numberOfLines={1} className="mt-1 text-[21px] font-black text-text">{String(value)}</Text>
              <Text numberOfLines={1} className="mt-1 text-[10px] text-muted">
                {liveStat?.trend || card.description}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <View className="rounded-[18px] border border-border bg-surface p-[15px]">
        <View className="flex-row items-center gap-2.5">
          <View className="h-[38px] w-[38px] items-center justify-center rounded-xl bg-secondary/10">
            <ArrowUpRightIcon color={colors.primary} size={18} />
          </View>
          <View>
            <Text className="text-sm font-extrabold text-text">Quick actions</Text>
            <Text className="mt-[3px] text-[10px] text-muted">Jump into your daily tasks</Text>
          </View>
        </View>
        <View className="mt-[13px] flex-row flex-wrap justify-between gap-2">
          {QUICK_ACTIONS.map((action) => {
            const Icon = action.Icon;
            return (
              <Pressable
                key={action.route}
                accessibilityRole="button"
                accessibilityLabel={`${action.label}: ${action.description}`}
                onPress={() => onNavigate?.(action.route)}
                className={`min-h-[58px] flex-row items-center gap-2.5 rounded-[13px] border border-border bg-background px-2.5 active:opacity-70 ${quickActionWidthClass}`}
              >
                <View className={`h-9 w-9 items-center justify-center rounded-[11px] ${action.className}`}>
                  <Icon color={colors.surface} size={20} />
                </View>
                <View className="min-w-0 flex-1">
                  <Text className="text-xs font-extrabold text-text">{action.label}</Text>
                  <Text numberOfLines={1} className="mt-[3px] text-[10px] text-muted">
                    {action.description}
                  </Text>
                </View>
                <ChevronRightIcon color={colors.muted} size={17} />
              </Pressable>
            );
          })}
        </View>
      </View>

      <View className={`gap-3.5 ${wideLayout ? 'flex-row items-stretch' : ''}`}>
        <View className={`min-w-0 rounded-[18px] border border-border bg-surface p-[15px] ${wideLayout ? 'flex-[2]' : 'w-full'}`}>
          <View className="flex-row items-center justify-between gap-2">
            <View className="min-w-0 flex-1 flex-row items-center gap-2.5">
              <View className="h-[38px] w-[38px] items-center justify-center rounded-xl bg-success/10">
                <ReceiptTextIcon color={colors.primary} size={18} />
              </View>
              <View className="min-w-0 flex-1">
                <Text className="text-sm font-extrabold text-text">Dress sales overview</Text>
                <Text className="mt-[3px] text-[10px] text-muted">Revenue for the selected period</Text>
              </View>
            </View>
            <CalendarDaysIcon color={colors.muted} size={18} />
          </View>

          <View className="mt-[13px] flex-row flex-wrap gap-1.5">
            {FILTERS.map((filter) => (
              <Pressable
                key={filter.id}
                accessibilityRole="button"
                accessibilityState={{ selected: datePreset === filter.id }}
                onPress={() => setDatePreset(filter.id)}
                className={`rounded-[10px] px-2.5 py-[7px] active:opacity-70 ${
                  datePreset === filter.id ? 'bg-primary' : 'bg-background'
                }`}
              >
                <Text className={`text-[10px] font-bold ${
                  datePreset === filter.id ? 'text-surface' : 'text-muted'
                }`}>
                  {filter.label}
                </Text>
              </Pressable>
            ))}
          </View>

          <View className="mt-[13px] flex-row gap-[7px]">
            <View className="min-w-0 flex-1 rounded-[10px] bg-background p-2">
              <Text className="text-[7px] font-extrabold tracking-[0.4px] text-muted">PERIOD REVENUE</Text>
              <Text numberOfLines={1} className="mt-1 text-xs font-black text-primary-dark">
                {formatCurrency(revenueTotal)}
              </Text>
            </View>
            <View className="min-w-0 flex-1 rounded-[10px] bg-background p-2">
              <Text className="text-[7px] font-extrabold tracking-[0.4px] text-muted">DAILY AVERAGE</Text>
              <Text numberOfLines={1} className="mt-1 text-xs font-black text-primary-dark">
                {formatCurrency(averageRevenue)}
              </Text>
            </View>
            <View className="min-w-0 flex-1 rounded-[10px] bg-background p-2">
              <Text className="text-[7px] font-extrabold tracking-[0.4px] text-muted">PEAK PERIOD</Text>
              <Text numberOfLines={1} className="mt-1 text-xs font-black text-primary-dark">
                {peakRevenue ? formatCurrency(peakRevenue.revenue) : '—'}
              </Text>
            </View>
          </View>

          {isLoading && !dashboardData ? (
            <View className="min-h-[150px] items-center justify-center gap-2">
              <ActivityIndicator color={colors.primary} />
              <Text className="text-[10px] text-muted">Loading sales data…</Text>
            </View>
          ) : revenueTrends.length ? (
            <View className="mt-3 h-[168px] flex-row items-end justify-around pt-[18px]">
              {revenueTrends.slice(-12).map((item, index) => {
                const amount = Number(item.revenue) || 0;
                const height = Math.max(4, Math.round((amount / maxRevenue) * 112));
                const label = item.label || item.month || '';
                return (
                  <View key={`${label}-${index}`} className="h-full min-w-0 flex-1 items-center justify-end px-0.5">
                    <Text numberOfLines={1} className="mb-[3px] w-full text-center text-[7px] text-muted">
                      {amount ? compactCurrency(amount) : ''}
                    </Text>
                    <View className="h-[116px] w-3/4 justify-end overflow-hidden rounded-[5px] bg-background">
                      <View className="w-full rounded-[5px] bg-secondary" style={{ height }} />
                    </View>
                    <Text numberOfLines={1} className="mt-[5px] w-full text-center text-[8px] text-muted">
                      {label}
                    </Text>
                  </View>
                );
              })}
            </View>
          ) : (
            <View className="min-h-[150px] items-center justify-center gap-2">
              <ReceiptTextIcon color={colors.muted} size={24} />
              <Text className="text-xs font-extrabold text-text">No sales recorded</Text>
              <Text className="text-center text-[10px] text-muted">Choose another period to view sales.</Text>
            </View>
          )}
        </View>

        <View className={`min-w-0 rounded-[18px] border border-border bg-surface p-[15px] ${wideLayout ? 'flex-1' : 'w-full'}`}>
          <View className="flex-row items-center gap-2.5">
            <View className="h-[38px] w-[38px] items-center justify-center rounded-xl bg-accent/15">
              <ShoppingBagIcon color={colors['primary-dark']} size={18} />
            </View>
            <View>
              <Text className="text-sm font-extrabold text-text">Order status</Text>
              <Text className="mt-[3px] text-[10px] text-muted">Fulfillment breakdown</Text>
            </View>
          </View>
          <View className="items-center border-b border-border py-[13px]">
            <Text className="text-[28px] font-black text-primary-dark">
              {dashboardData?.totalOrdersCount ?? orderStatusTotal}
            </Text>
            <Text className="mt-0.5 text-[8px] font-extrabold tracking-[1px] text-muted">TOTAL ORDERS</Text>
          </View>
          <View className="gap-3 pt-[13px]">
            {STATUS_ITEMS.map((item) => {
              const count = Number(orderStatusCounts[item.key]) || 0;
              const percent = orderStatusTotal ? Math.round((count / orderStatusTotal) * 100) : 0;
              return (
                <View key={item.key} className="gap-1.5">
                  <View className="flex-row items-center gap-1.5">
                    <View className={`h-2 w-2 rounded-full ${item.className}`} />
                    <Text className="flex-1 text-[10px] font-semibold text-text">{item.key}</Text>
                    <Text className="text-[10px] font-extrabold text-text">{count}</Text>
                    <Text className="w-[30px] text-right text-[9px] text-muted">{percent}%</Text>
                  </View>
                  <View className="h-1.5 overflow-hidden rounded bg-background">
                    <View className={`h-full rounded ${item.className}`} style={{ width: `${percent}%` }} />
                  </View>
                </View>
              );
            })}
          </View>
        </View>
      </View>

      <View className={`gap-3.5 ${wideLayout ? 'flex-row items-stretch' : ''}`}>
        <View className={`min-w-0 rounded-[18px] border border-border bg-surface p-[15px] ${wideLayout ? 'flex-[2]' : 'w-full'}`}>
          <View className="flex-row items-center justify-between gap-2">
            <View className="min-w-0 flex-1 flex-row items-center gap-2.5">
              <View className="h-[38px] w-[38px] items-center justify-center rounded-xl bg-secondary/10">
                <ClipboardListIcon color={colors.primary} size={18} />
              </View>
              <View className="min-w-0 flex-1">
                <Text className="text-sm font-extrabold text-text">Recent dress orders</Text>
                <Text className="mt-[3px] text-[10px] text-muted">Latest customer orders</Text>
              </View>
            </View>
            <Pressable
              accessibilityRole="button"
              onPress={() => onNavigate?.('Orders')}
              className="flex-row items-center gap-1 py-1 pl-1 active:opacity-70"
            >
              <Text className="text-[10px] font-extrabold text-primary">View all</Text>
              <ArrowUpRightIcon color={colors.primary} size={14} />
            </Pressable>
          </View>
          {recentOrders.length ? (
            <View className="mt-3">
              {recentOrders.slice(0, 6).map((order, index) => (
                <Pressable
                  key={order.id || order.rawId || index}
                  accessibilityRole="button"
                  onPress={() => onNavigate?.('Orders')}
                  className="min-h-[57px] flex-row items-center justify-between gap-2 border-t border-border py-2 active:opacity-70"
                >
                  <View className="min-w-0 flex-1">
                    <Text numberOfLines={1} className="text-[11px] font-extrabold text-primary-dark">
                      {order.id || `#${index + 1}`}
                    </Text>
                    <Text numberOfLines={1} className="mt-[3px] text-[10px] text-muted">
                      {order.customer || 'Customer'}
                    </Text>
                  </View>
                  <View className="items-end gap-[5px]">
                    <Text className="text-[11px] font-extrabold text-text">{formatCurrency(order.amount)}</Text>
                    <View className={`rounded-lg px-[7px] py-[3px] ${getStatusClasses(order.status)}`}>
                      <Text className="text-[8px] font-extrabold">{order.status || 'Pending'}</Text>
                    </View>
                  </View>
                </Pressable>
              ))}
            </View>
          ) : (
            <EmptyState
              Icon={ShoppingBagIcon}
              title="No recent orders yet"
              message="New dress orders will appear here."
            />
          )}
        </View>

        <View className={`min-w-0 rounded-[18px] border border-border bg-surface p-[15px] ${wideLayout ? 'flex-1' : 'w-full'}`}>
          <View className="flex-row items-center justify-between gap-2">
            <View className="min-w-0 flex-1">
              <Text className="text-sm font-extrabold text-text">Latest dresses</Text>
              <Text className="mt-[3px] text-[10px] text-muted">Recently added to your catalog</Text>
            </View>
            <Pressable
              accessibilityRole="button"
              onPress={() => onNavigate?.('Products')}
              className="flex-row items-center gap-1 py-1 pl-1 active:opacity-70"
            >
              <Text className="text-[10px] font-extrabold text-primary">View all</Text>
              <ArrowUpRightIcon color={colors.primary} size={14} />
            </Pressable>
          </View>
          {topProducts.length ? (
            <View className="mt-3">
              {topProducts.slice(0, 5).map((product, index) => (
                <ProductRow
                  key={product.id || index}
                  product={product}
                  onPress={() => onNavigate?.('Products')}
                />
              ))}
            </View>
          ) : (
            <EmptyState
              Icon={ShirtIcon}
              title="No dresses yet"
              message="New dress styles will appear here."
            />
          )}
        </View>
      </View>

      <View className="flex-row items-center justify-end gap-[5px]">
        <CalendarDaysIcon color={colors.muted} size={13} />
        <Text className="text-[9px] text-muted">{dateLabel}</Text>
      </View>
    </View>
  );
}

function EmptyState({ Icon, title, message }) {
  return (
    <View className="min-h-[158px] items-center justify-center px-3.5">
      <View className="mb-2.5 h-[42px] w-[42px] items-center justify-center rounded-[13px] bg-secondary/10">
        <Icon color={colors.secondary} size={21} />
      </View>
      <Text className="text-center text-xs font-extrabold text-text">{title}</Text>
      <Text className="mt-1 text-center text-[10px] leading-[15px] text-muted">{message}</Text>
    </View>
  );
}

function ProductRow({ product, onPress }) {
  const [imageFailed, setImageFailed] = useState(false);
  const uri = getImageUri(product.img || product.image);
  const hasImage = uri && !imageFailed;

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      className="min-h-[60px] flex-row items-center gap-2.5 border-t border-border py-2 active:opacity-70"
    >
      {hasImage ? (
        <Image
          source={{ uri }}
          className="h-11 w-11 rounded-xl bg-background"
          resizeMode="cover"
          onError={() => setImageFailed(true)}
          accessibilityLabel={product.name || 'Product image'}
        />
      ) : (
        <View className="h-11 w-11 items-center justify-center rounded-xl bg-secondary/10">
          <ShirtIcon color={colors.primary} size={20} />
        </View>
      )}
      <View className="min-w-0 flex-1">
        <Text numberOfLines={1} className="text-[11px] font-extrabold text-text">
          {product.name || 'Untitled dress'}
        </Text>
        <Text numberOfLines={1} className="mt-1 text-[9px] text-muted">
          {product.cat || product.category || 'Dress'}
          {typeof product.stock === 'number' ? ` · ${product.stock} left` : ''}
        </Text>
      </View>
      <Text numberOfLines={1} className="max-w-[82px] text-right text-[11px] font-black text-primary-dark">
        {formatCurrency(product.price)}
      </Text>
    </Pressable>
  );
}
