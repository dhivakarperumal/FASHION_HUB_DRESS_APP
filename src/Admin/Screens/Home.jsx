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
import SparklesIcon from 'lucide-react-native/icons/sparkles';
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
  {
    id: 'total_customers',
    label: 'Total Customers',
    description: 'Registered shoppers',
    Icon: UsersIcon,
    color: colors.secondary,
    iconBgClass: 'bg-secondary',
    glowClass: 'bg-secondary/15',
    borderClass: 'border-secondary/25',
    pillBgClass: 'bg-secondary/15',
    pillTextClass: 'text-secondary-dark',
    dotClass: 'bg-secondary',
    route: 'Customers',
  },
  {
    id: 'total_products',
    label: 'Total Dresses',
    description: 'Styles in catalog',
    Icon: ShirtIcon,
    color: colors.info,
    iconBgClass: 'bg-info',
    glowClass: 'bg-info/10',
    borderClass: 'border-info/20',
    pillBgClass: 'bg-info/10',
    pillTextClass: 'text-info',
    dotClass: 'bg-info',
    route: 'Products',
  },
  {
    id: 'today_sales',
    label: "Today's Sales",
    description: 'Billing & orders today',
    Icon: ReceiptTextIcon,
    color: colors.success,
    iconBgClass: 'bg-success',
    glowClass: 'bg-success/10',
    borderClass: 'border-success/20',
    pillBgClass: 'bg-success/10',
    pillTextClass: 'text-success',
    dotClass: 'bg-success',
    route: 'Billing',
  },
  {
    id: 'dress_stock_value',
    label: 'Stock Value',
    description: 'Live inventory value',
    Icon: ShoppingBagIcon,
    color: colors.warning,
    iconBgClass: 'bg-warning',
    glowClass: 'bg-warning/10',
    borderClass: 'border-warning/20',
    pillBgClass: 'bg-warning/10',
    pillTextClass: 'text-warning',
    dotClass: 'bg-warning',
    route: 'Products',
  },
  {
    id: 'active_orders',
    label: 'Active Orders',
    description: 'Pending & in progress',
    Icon: ClipboardListIcon,
    color: colors.primary,
    iconBgClass: 'bg-primary',
    glowClass: 'bg-primary/10',
    borderClass: 'border-primary/20',
    pillBgClass: 'bg-primary/10',
    pillTextClass: 'text-primary',
    dotClass: 'bg-primary',
    route: 'Orders',
  },
  {
    id: 'total_categories',
    label: 'Categories',
    description: 'Active collections',
    Icon: TagsIcon,
    color: '#7044A5',
    iconBgClass: 'bg-[#7044A5]',
    glowClass: 'bg-[#7044A5]/10',
    borderClass: 'border-[#7044A5]/20',
    pillBgClass: 'bg-[#7044A5]/10',
    pillTextClass: 'text-[#5B358A]',
    dotClass: 'bg-[#7044A5]',
    route: 'Categories',
  },
  {
    id: 'completed_orders',
    label: 'Completed Orders',
    description: 'Delivered dress orders',
    Icon: CheckCircle2Icon,
    color: colors.info,
    iconBgClass: 'bg-info',
    glowClass: 'bg-info/10',
    borderClass: 'border-info/20',
    pillBgClass: 'bg-info/10',
    pillTextClass: 'text-info',
    dotClass: 'bg-info',
    route: 'Orders',
  },
  {
    id: 'low_stock_products',
    label: 'Low Stock',
    description: 'At or below 10 units',
    Icon: TriangleAlertIcon,
    color: colors.danger,
    iconBgClass: 'bg-danger',
    glowClass: 'bg-danger/10',
    borderClass: 'border-danger/25',
    pillBgClass: 'bg-danger/10',
    pillTextClass: 'text-danger',
    dotClass: 'bg-danger',
    route: 'Products',
  },
];

const QUICK_ACTIONS = [
  { label: 'Add Dress', description: 'Create a product listing', route: 'AddProduct', Icon: ShirtIcon, className: 'bg-primary' },
  { label: 'All Dresses', description: 'Browse your catalog', route: 'Products', Icon: PackageIcon, className: 'bg-info' },
  { label: 'New Orders', description: 'Review incoming orders', route: 'Orders', Icon: ClipboardListIcon, className: 'bg-secondary' },
  { label: 'New Bill', description: 'Create a customer bill', route: 'Billing', Icon: ReceiptTextIcon, className: 'bg-success' },
  { label: 'Categories', description: 'Manage collections', route: 'Categories', Icon: TagsIcon, className: 'bg-[#7044A5]' },
  { label: 'Customers', description: 'View your shoppers', route: 'Customers', Icon: UsersIcon, className: 'bg-warning' },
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

function getStatusStyles(status) {
  switch (status) {
    case 'Delivered':
    case 'Completed':
      return { badge: 'bg-success/15', text: 'text-success' };
    case 'Processing':
      return { badge: 'bg-secondary/20', text: 'text-secondary-dark' };
    case 'Shipped':
      return { badge: 'bg-info/15', text: 'text-info' };
    case 'Cancelled':
      return { badge: 'bg-danger/15', text: 'text-danger' };
    default:
      return { badge: 'bg-accent/15', text: 'text-primary-dark' };
  }
}

function getInitials(name) {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return 'C';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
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
  const statColumns = width >= 980 ? 4 : width >= 340 ? 2 : 1;
  const quickActionColumns = width >= 900 ? 3 : width >= 340 ? 2 : 1;
  const wideLayout = width >= 900;
  const statWidthClass = statColumns === 4
    ? 'w-[23.8%]'
    : statColumns === 2
      ? 'w-[48.5%]'
      : 'w-full';
  const quickActionWidthClass = quickActionColumns === 3
    ? 'w-[32%]'
    : quickActionColumns === 2
      ? 'w-[48.5%]'
      : 'w-full';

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
  const deliveredCount = Number(orderStatusCounts.Delivered) || 0;
  const fulfillmentRate = orderStatusTotal
    ? Math.round((deliveredCount / orderStatusTotal) * 100)
    : 0;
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
  const activeFilterLabel = FILTERS.find((f) => f.id === datePreset)?.label || 'All time';
  const dateLabel = new Intl.DateTimeFormat('en-IN', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date());

  return (
    <View className="mt-4 w-full gap-5 pb-6">
      {/* Editorial Boutique Hero Card */}
      <View className="overflow-hidden rounded-3xl bg-primary-dark p-5 shadow-md">
        <Image
          source={require('../../Images/welcome.png')}
          resizeMode="cover"
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            top: 0,
            bottom: 0,
            width: '100%',
            height: '100%',
          }}
          accessible={false}
        />
        <View
          pointerEvents="none"
          className="absolute inset-0 bg-primary-dark/70"
        />
        <View className="absolute -right-12 -top-12 h-44 w-44 rounded-full bg-primary/45" />
        <View className="absolute -bottom-20 -right-10 h-56 w-56 rounded-full border-[26px] border-secondary/15" />

        <View className="z-10 flex-row flex-wrap items-center justify-between gap-2">
          <View className="flex-row items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1.5">
            <SparklesIcon color={colors['secondary-light']} size={13} />
            <Text className="text-[10px] font-extrabold tracking-[1.1px] text-secondary-light">
              DRESS STUDIO ADMIN
            </Text>
          </View>

          <View className="flex-row items-center gap-2">
            <View
              className={`flex-row items-center gap-1.5 rounded-full px-2.5 py-1.5 ${
                hasError ? 'bg-danger' : 'border border-white/15 bg-white/10'
              }`}
            >
              <View
                className={`h-2 w-2 rounded-full ${
                  hasError ? 'bg-white' : 'bg-[#6EE7B7]'
                }`}
              />
              <Text className="text-[10px] font-bold text-surface">
                {hasError ? 'Offline' : 'Live · 30s'}
              </Text>
            </View>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Refresh dashboard data"
              disabled={isRefreshing}
              onPress={refreshNow}
              className="min-h-[30px] flex-row items-center justify-center gap-1.5 rounded-full border border-secondary/40 bg-secondary/20 px-3 py-1 active:opacity-75 disabled:opacity-60"
            >
              {isRefreshing ? (
                <ActivityIndicator color={colors['secondary-light']} size="small" />
              ) : (
                <RefreshCwIcon color={colors['secondary-light']} size={13} />
              )}
              <Text className="text-[11px] font-bold text-secondary-light">Refresh</Text>
            </Pressable>
          </View>
        </View>

        <View className="z-10 mt-5 flex-row items-center justify-between gap-3">
          <View className="min-w-0 flex-1">
            <Text className="text-xs font-semibold tracking-[0.3px] text-[#EAD2DC]">
              Studio Pulse &amp; Overview
            </Text>
            <Text className="mt-1 text-[28px] font-extrabold leading-9 tracking-[-0.5px] text-white">
              Fashion Hub
            </Text>
            <Text className="mt-1.5 max-w-[340px] text-[13px] leading-[19px] text-[#E6CCD6]">
              Curate your dress catalog, monitor custom orders, and track boutique billing in real time.
            </Text>
          </View>

          <View className="h-[68px] w-[68px] items-center justify-center rounded-2xl border border-white/15 bg-white/10">
            <ShirtIcon color={colors['secondary-light']} size={36} strokeWidth={1.6} />
          </View>
        </View>

        <View className="z-10 mt-5 flex-row flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-3.5">
          <Text className="text-[10px] font-extrabold tracking-[1.4px] text-secondary-light">
            STYLE · CRAFT · ELEGANCE
          </Text>
          <View className="flex-row items-center gap-1.5">
            <CalendarDaysIcon color="#EAD2DC" size={13} />
            <Text className="text-[11px] font-semibold text-[#EAD2DC]">{dateLabel}</Text>
          </View>
        </View>
      </View>

      {hasError ? (
        <View
          accessibilityRole="alert"
          className="flex-row items-center gap-3 rounded-2xl border border-danger/25 bg-danger/10 px-4 py-3"
        >
          <View className="h-9 w-9 items-center justify-center rounded-xl bg-danger/15">
            <TriangleAlertIcon color={colors.danger} size={18} />
          </View>
          <Text className="flex-1 text-xs font-medium leading-[18px] text-danger">
            {dashboardData
              ? 'Could not refresh right now. Showing the last loaded snapshot.'
              : 'Dashboard data is unavailable. Check your connection and try again.'}
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Retry loading dashboard data"
            disabled={isRefreshing}
            onPress={refreshNow}
            className="rounded-xl bg-danger px-3 py-1.5 active:opacity-75 disabled:opacity-60"
          >
            <Text className="text-[11px] font-bold text-surface">Retry</Text>
          </Pressable>
        </View>
      ) : null}

      {/* Key Metrics Section */}
      <View className="gap-3">
        <View className="flex-row items-center justify-between px-0.5">
          <View className="flex-row items-center gap-2.5">
            <View className="h-10 w-10 items-center justify-center rounded-2xl bg-primary shadow-sm">
              <ChartNoAxesColumnIncreasingIcon color={colors.surface} size={18} />
            </View>
            <View>
              <Text className="text-[10px] font-extrabold tracking-[1.1px] text-secondary-dark">
                LIVE BOUTIQUE METRICS
              </Text>
              <Text className="mt-0.5 text-[17px] font-extrabold text-text">
                Studio at a glance
              </Text>
            </View>
          </View>
          <View className="flex-row items-center gap-1.5 rounded-full border border-secondary/30 bg-secondary/15 px-3 py-1.5">
            <Text className="text-xs font-black text-primary-dark">08</Text>
            <Text className="text-[11px] font-bold text-primary-dark">KPIs</Text>
          </View>
        </View>

        <View className="flex-row flex-wrap justify-between gap-y-3">
          {STAT_CARDS.map((card) => {
            const liveStat = stats.find((stat) => stat.id === card.id);
            const Icon = card.Icon;
            const hasValue = liveStat && liveStat.value !== undefined && liveStat.value !== null;
            const displayValue = hasValue
              ? String(liveStat.value)
              : isLoading
                ? '…'
                : '—';
            const isLowStockAlert =
              card.id === 'low_stock_products' && Number(liveStat?.value) > 0;

            return (
              <Pressable
                key={card.id}
                accessibilityRole="button"
                onPress={() => onNavigate?.(card.route)}
                className={`relative min-h-[144px] justify-between overflow-hidden rounded-[22px] border bg-surface p-3.5 shadow-sm active:scale-[0.98] active:opacity-85 ${statWidthClass} ${
                  isLowStockAlert ? 'border-danger/45' : card.borderClass
                }`}
              >
                <View
                  pointerEvents="none"
                  className={`absolute -right-7 -top-7 h-24 w-24 rounded-full ${
                    isLowStockAlert ? 'bg-danger/15' : card.glowClass
                  }`}
                />
                <View
                  pointerEvents="none"
                  className={`absolute -bottom-8 -right-4 h-16 w-16 rounded-full opacity-60 ${
                    isLowStockAlert ? 'bg-danger/10' : card.glowClass
                  }`}
                />

                <View className="z-10 flex-row items-center justify-between">
                  <View
                    className={`h-11 w-11 items-center justify-center rounded-2xl shadow-sm ${
                      isLowStockAlert ? 'bg-danger' : card.iconBgClass
                    }`}
                  >
                    <Icon color={colors.surface} size={20} strokeWidth={2.2} />
                  </View>
                  <View
                    className={`h-7 w-7 items-center justify-center rounded-full border border-border/60 bg-surface/90 ${
                      isLowStockAlert ? 'border-danger/30' : ''
                    }`}
                  >
                    <ChevronRightIcon
                      color={isLowStockAlert ? colors.danger : card.color}
                      size={15}
                      strokeWidth={2.4}
                    />
                  </View>
                </View>

                <View className="z-10 mt-3.5">
                  <Text
                    numberOfLines={1}
                    className="text-[11px] font-bold uppercase tracking-[0.4px] text-muted"
                  >
                    {liveStat?.label || card.label}
                  </Text>
                  <Text
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.75}
                    className={`mt-1 text-[24px] font-black tracking-tight ${
                      isLowStockAlert ? 'text-danger' : 'text-primary-dark'
                    }`}
                  >
                    {displayValue}
                  </Text>
                </View>

                <View
                  className={`z-10 mt-2.5 max-w-full flex-row items-center gap-1.5 self-start rounded-full px-2.5 py-1 ${
                    isLowStockAlert ? 'bg-danger/15' : card.pillBgClass
                  }`}
                >
                  <View
                    className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                      isLowStockAlert ? 'bg-danger' : card.dotClass
                    }`}
                  />
                  <Text
                    numberOfLines={1}
                    className={`shrink text-[10px] font-bold ${
                      isLowStockAlert ? 'text-danger' : card.pillTextClass
                    }`}
                  >
                    {liveStat?.trend || card.description}
                  </Text>
                </View>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Quick Actions */}
      <View className="rounded-3xl border border-border bg-surface p-4 shadow-sm">
        <View className="flex-row items-center justify-between gap-2">
          <View className="flex-row items-center gap-2.5">
            <View className="h-10 w-10 items-center justify-center rounded-xl bg-primary/10">
              <ArrowUpRightIcon color={colors.primary} size={19} />
            </View>
            <View>
              <Text className="text-base font-extrabold text-text">Quick actions</Text>
              <Text className="mt-0.5 text-xs text-muted">Jump straight into daily tasks</Text>
            </View>
          </View>
        </View>

        <View className="mt-3.5 flex-row flex-wrap justify-between gap-y-2.5">
          {QUICK_ACTIONS.map((action) => {
            const Icon = action.Icon;
            return (
              <Pressable
                key={action.route}
                accessibilityRole="button"
                accessibilityLabel={`${action.label}: ${action.description}`}
                onPress={() => onNavigate?.(action.route)}
                className={`min-h-[64px] flex-row items-center gap-2.5 rounded-2xl border border-border/80 bg-background px-3 py-2.5 active:opacity-75 ${quickActionWidthClass}`}
              >
                <View className={`h-10 w-10 items-center justify-center rounded-xl shadow-sm ${action.className}`}>
                  <Icon color={colors.surface} size={19} />
                </View>
                <View className="min-w-0 flex-1">
                  <Text numberOfLines={1} className="text-[13px] font-bold text-text">
                    {action.label}
                  </Text>
                  <Text numberOfLines={1} className="mt-0.5 text-[11px] text-muted">
                    {action.description}
                  </Text>
                </View>
                <ChevronRightIcon color={colors.muted} size={16} />
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Sales Overview & Order Status */}
      <View className={`gap-4 ${wideLayout ? 'flex-row items-stretch' : ''}`}>
        <View className={`min-w-0 rounded-3xl border border-border bg-surface p-4 shadow-sm ${wideLayout ? 'flex-[2]' : 'w-full'}`}>
          <View className="flex-row items-center justify-between gap-2">
            <View className="min-w-0 flex-1 flex-row items-center gap-2.5">
              <View className="h-10 w-10 items-center justify-center rounded-xl bg-success/15">
                <ReceiptTextIcon color={colors.success} size={19} />
              </View>
              <View className="min-w-0 flex-1">
                <Text className="text-base font-extrabold text-text">Dress sales overview</Text>
                <Text className="mt-0.5 text-xs text-muted">
                  Revenue for {activeFilterLabel.toLowerCase()}
                </Text>
              </View>
            </View>
            <View className="flex-row items-center gap-1 rounded-full border border-border bg-background px-2.5 py-1">
              <CalendarDaysIcon color={colors.primary} size={13} />
              <Text className="text-[11px] font-semibold text-primary-dark">{activeFilterLabel}</Text>
            </View>
          </View>

          <View className="mt-3.5 flex-row rounded-xl border border-border/70 bg-background p-1">
            {FILTERS.map((filter) => {
              const selected = datePreset === filter.id;
              return (
                <Pressable
                  key={filter.id}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  onPress={() => setDatePreset(filter.id)}
                  className={`flex-1 items-center justify-center rounded-lg py-2 active:opacity-75 ${
                    selected ? 'bg-primary shadow-sm' : ''
                  }`}
                >
                  <Text
                    numberOfLines={1}
                    className={`text-[11px] font-bold ${
                      selected ? 'text-surface' : 'text-muted'
                    }`}
                  >
                    {filter.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <View className="mt-3.5 flex-row gap-2">
            <View className="min-w-0 flex-1 rounded-2xl border border-primary/15 bg-primary/5 p-3">
              <Text numberOfLines={1} className="text-[10px] font-bold tracking-[0.4px] text-primary">
                REVENUE
              </Text>
              <Text numberOfLines={1} className="mt-1 text-[15px] font-black text-primary-dark">
                {formatCurrency(revenueTotal)}
              </Text>
            </View>
            <View className="min-w-0 flex-1 rounded-2xl border border-border bg-background p-3">
              <Text numberOfLines={1} className="text-[10px] font-bold tracking-[0.4px] text-muted">
                DAILY AVG
              </Text>
              <Text numberOfLines={1} className="mt-1 text-[15px] font-black text-text">
                {formatCurrency(averageRevenue)}
              </Text>
            </View>
            <View className="min-w-0 flex-1 rounded-2xl border border-secondary/30 bg-secondary/10 p-3">
              <Text numberOfLines={1} className="text-[10px] font-bold tracking-[0.4px] text-secondary-dark">
                PEAK
              </Text>
              <Text numberOfLines={1} className="mt-1 text-[15px] font-black text-primary-dark">
                {peakRevenue ? formatCurrency(peakRevenue.revenue) : '—'}
              </Text>
            </View>
          </View>

          {isLoading && !dashboardData ? (
            <View className="min-h-[175px] items-center justify-center gap-2.5">
              <ActivityIndicator color={colors.primary} />
              <Text className="text-xs font-medium text-muted">Loading sales trends…</Text>
            </View>
          ) : revenueTrends.length ? (
            <View className="relative mt-4 rounded-2xl border border-border/60 bg-background/60 px-2.5 pb-2.5 pt-4">
              <View className="h-[164px] flex-row items-end justify-around">
                {revenueTrends.slice(-12).map((item, index) => {
                  const amount = Number(item.revenue) || 0;
                  const height = Math.max(6, Math.round((amount / maxRevenue) * 110));
                  const label = item.label || item.month || '';
                  const isPeak = peakRevenue && amount > 0 && amount === Number(peakRevenue.revenue);
                  return (
                    <View key={`${label}-${index}`} className="h-full min-w-0 flex-1 items-center justify-end px-0.5">
                      <Text
                        numberOfLines={1}
                        className={`mb-1 w-full text-center text-[9px] ${
                          isPeak ? 'font-extrabold text-primary' : 'font-semibold text-muted'
                        }`}
                      >
                        {amount ? compactCurrency(amount) : ''}
                      </Text>
                      <View className="h-[114px] w-[72%] justify-end overflow-hidden rounded-lg bg-border/35">
                        <View
                          className={`w-full rounded-t-lg ${isPeak ? 'bg-primary' : 'bg-secondary'}`}
                          style={{ height }}
                        />
                      </View>
                      <Text numberOfLines={1} className="mt-1.5 w-full text-center text-[10px] font-medium text-muted">
                        {label}
                      </Text>
                    </View>
                  );
                })}
              </View>
            </View>
          ) : (
            <View className="mt-3 min-h-[165px] items-center justify-center gap-2 rounded-2xl border border-dashed border-border bg-background/60 px-4">
              <ReceiptTextIcon color={colors.muted} size={26} />
              <Text className="text-[13px] font-bold text-text">No sales recorded</Text>
              <Text className="text-center text-xs text-muted">
                Choose another date range to view revenue trends.
              </Text>
            </View>
          )}
        </View>

        <View className={`min-w-0 rounded-3xl border border-border bg-surface p-4 shadow-sm ${wideLayout ? 'flex-1' : 'w-full'}`}>
          <View className="flex-row items-center gap-2.5">
            <View className="h-10 w-10 items-center justify-center rounded-xl bg-secondary/15">
              <ShoppingBagIcon color={colors['primary-dark']} size={19} />
            </View>
            <View>
              <Text className="text-base font-extrabold text-text">Order status</Text>
              <Text className="mt-0.5 text-xs text-muted">Fulfillment breakdown</Text>
            </View>
          </View>

          <View className="mt-3.5 flex-row items-center justify-between rounded-2xl border border-border/80 bg-background px-4 py-3.5">
            <View>
              <Text className="text-[10px] font-bold tracking-[0.8px] text-muted">
                TOTAL ORDERS
              </Text>
              <Text className="mt-0.5 text-[28px] font-black leading-8 text-primary-dark">
                {dashboardData?.totalOrdersCount ?? orderStatusTotal}
              </Text>
            </View>
            <View className="items-end">
              <View className="rounded-full bg-success/15 px-2.5 py-1">
                <Text className="text-[11px] font-extrabold text-success">
                  {fulfillmentRate}% delivered
                </Text>
              </View>
              <Text className="mt-1 text-[11px] text-muted">
                {deliveredCount} completed
              </Text>
            </View>
          </View>

          <View className="mt-3 h-2.5 flex-row overflow-hidden rounded-full bg-background">
            {orderStatusTotal > 0 ? (
              STATUS_ITEMS.map((item) => {
                const count = Number(orderStatusCounts[item.key]) || 0;
                if (!count) return null;
                const percent = (count / orderStatusTotal) * 100;
                return (
                  <View
                    key={item.key}
                    className={`h-full ${item.className}`}
                    style={{ width: `${percent}%` }}
                  />
                );
              })
            ) : (
              <View className="h-full w-full bg-border/60" />
            )}
          </View>

          <View className="mt-4 gap-3">
            {STATUS_ITEMS.map((item) => {
              const count = Number(orderStatusCounts[item.key]) || 0;
              const percent = orderStatusTotal ? Math.round((count / orderStatusTotal) * 100) : 0;
              return (
                <View key={item.key} className="gap-1.5">
                  <View className="flex-row items-center gap-2">
                    <View className={`h-2.5 w-2.5 rounded-full ${item.className}`} />
                    <Text className="flex-1 text-xs font-semibold text-text">{item.key}</Text>
                    <Text className="text-xs font-extrabold text-text">{count}</Text>
                    <Text className="w-9 text-right text-[11px] font-semibold text-muted">
                      {percent}%
                    </Text>
                  </View>
                  <View className="h-2 overflow-hidden rounded-full bg-background">
                    <View className={`h-full rounded-full ${item.className}`} style={{ width: `${percent}%` }} />
                  </View>
                </View>
              );
            })}
          </View>
        </View>
      </View>

      {/* Recent Orders & Latest Dresses */}
      <View className={`gap-4 ${wideLayout ? 'flex-row items-stretch' : ''}`}>
        <View className={`min-w-0 rounded-3xl border border-border bg-surface p-4 shadow-sm ${wideLayout ? 'flex-[2]' : 'w-full'}`}>
          <View className="flex-row items-center justify-between gap-2">
            <View className="min-w-0 flex-1 flex-row items-center gap-2.5">
              <View className="h-10 w-10 items-center justify-center rounded-xl bg-secondary/15">
                <ClipboardListIcon color={colors.primary} size={19} />
              </View>
              <View className="min-w-0 flex-1">
                <Text className="text-base font-extrabold text-text">Recent dress orders</Text>
                <Text className="mt-0.5 text-xs text-muted">Latest customer purchases</Text>
              </View>
            </View>
            <Pressable
              accessibilityRole="button"
              onPress={() => onNavigate?.('Orders')}
              className="flex-row items-center gap-1 rounded-full bg-primary/10 px-3 py-1.5 active:opacity-75"
            >
              <Text className="text-[11px] font-bold text-primary">View all</Text>
              <ArrowUpRightIcon color={colors.primary} size={14} />
            </Pressable>
          </View>

          {recentOrders.length ? (
            <View className="mt-3 gap-2">
              {recentOrders.slice(0, 6).map((order, index) => {
                const statusStyle = getStatusStyles(order.status);
                const customerName = order.customer || 'Customer';
                return (
                  <Pressable
                    key={order.id || order.rawId || index}
                    accessibilityRole="button"
                    onPress={() => onNavigate?.('Orders')}
                    className="flex-row items-center gap-3 rounded-2xl border border-border/70 bg-background/60 px-3 py-2.5 active:opacity-75"
                  >
                    <View className="h-10 w-10 items-center justify-center rounded-full bg-primary/10">
                      <Text className="text-xs font-extrabold text-primary">
                        {getInitials(customerName)}
                      </Text>
                    </View>
                    <View className="min-w-0 flex-1">
                      <Text numberOfLines={1} className="text-[13px] font-bold text-primary-dark">
                        {order.id || `#${index + 1}`}
                      </Text>
                      <Text numberOfLines={1} className="mt-0.5 text-xs text-muted">
                        {customerName}
                      </Text>
                    </View>
                    <View className="items-end gap-1">
                      <Text className="text-[13px] font-extrabold text-text">
                        {formatCurrency(order.amount)}
                      </Text>
                      <View className={`rounded-full px-2.5 py-0.5 ${statusStyle.badge}`}>
                        <Text className={`text-[10px] font-bold ${statusStyle.text}`}>
                          {order.status || 'Pending'}
                        </Text>
                      </View>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          ) : (
            <EmptyState
              Icon={ShoppingBagIcon}
              title="No recent orders yet"
              message="New dress orders will appear here."
            />
          )}
        </View>

        <View className={`min-w-0 rounded-3xl border border-border bg-surface p-4 shadow-sm ${wideLayout ? 'flex-1' : 'w-full'}`}>
          <View className="flex-row items-center justify-between gap-2">
            <View className="min-w-0 flex-1 flex-row items-center gap-2.5">
              <View className="h-10 w-10 items-center justify-center rounded-xl bg-accent/15">
                <ShirtIcon color={colors.primary} size={19} />
              </View>
              <View className="min-w-0 flex-1">
                <Text className="text-base font-extrabold text-text">Latest dresses</Text>
                <Text className="mt-0.5 text-xs text-muted">Fresh catalog arrivals</Text>
              </View>
            </View>
            <Pressable
              accessibilityRole="button"
              onPress={() => onNavigate?.('Products')}
              className="flex-row items-center gap-1 rounded-full bg-primary/10 px-3 py-1.5 active:opacity-75"
            >
              <Text className="text-[11px] font-bold text-primary">View all</Text>
              <ArrowUpRightIcon color={colors.primary} size={14} />
            </Pressable>
          </View>

          {topProducts.length ? (
            <View className="mt-3 gap-2">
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
    </View>
  );
}

function EmptyState({ Icon, title, message }) {
  return (
    <View className="mt-3 min-h-[164px] items-center justify-center rounded-2xl border border-dashed border-border bg-background/60 px-4">
      <View className="mb-2.5 h-11 w-11 items-center justify-center rounded-2xl bg-secondary/15">
        <Icon color={colors.secondary} size={22} />
      </View>
      <Text className="text-center text-[13px] font-bold text-text">{title}</Text>
      <Text className="mt-1 text-center text-xs leading-[17px] text-muted">{message}</Text>
    </View>
  );
}

function ProductRow({ product, onPress }) {
  const [imageFailed, setImageFailed] = useState(false);
  const uri = getImageUri(product.img || product.image);
  const hasImage = uri && !imageFailed;
  const hasNumericStock = typeof product.stock === 'number';
  const lowStock = hasNumericStock && product.stock <= 10;

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      className="min-h-[64px] flex-row items-center gap-3 rounded-2xl border border-border/70 bg-background/60 px-3 py-2 active:opacity-75"
    >
      {hasImage ? (
        <Image
          source={{ uri }}
          className="h-12 w-12 rounded-xl border border-border bg-surface"
          resizeMode="cover"
          onError={() => setImageFailed(true)}
          accessibilityLabel={product.name || 'Product image'}
        />
      ) : (
        <View className="h-12 w-12 items-center justify-center rounded-xl border border-border/70 bg-secondary/15">
          <ShirtIcon color={colors.primary} size={21} />
        </View>
      )}
      <View className="min-w-0 flex-1">
        <Text numberOfLines={1} className="text-[13px] font-bold text-text">
          {product.name || 'Untitled dress'}
        </Text>
        <View className="mt-0.5 flex-row items-center gap-1.5">
          <Text numberOfLines={1} className="text-[11px] text-muted">
            {product.cat || product.category || 'Dress'}
          </Text>
          {hasNumericStock ? (
            <Text
              numberOfLines={1}
              className={`text-[11px] font-semibold ${lowStock ? 'text-danger' : 'text-muted'}`}
            >
              · {product.stock} left
            </Text>
          ) : null}
        </View>
      </View>
      <Text numberOfLines={1} className="max-w-[90px] text-right text-[13px] font-extrabold text-primary-dark">
        {formatCurrency(product.price)}
      </Text>
    </Pressable>
  );
}
