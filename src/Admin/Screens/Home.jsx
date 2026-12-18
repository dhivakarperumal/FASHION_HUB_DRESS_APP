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

const COLORS = {
  primary: '#004D40',
  primaryDark: '#00382F',
  secondary: '#0F766E',
  accent: '#D4A017',
  background: '#F6F8F7',
  surface: '#FFFFFF',
  text: '#19332D',
  muted: '#71817D',
  border: '#E1E9E6',
  danger: '#B42318',
  success: '#15803D',
};

const STATUS_ITEMS = [
  { key: 'Pending', color: '#D4A017' },
  { key: 'Processing', color: '#0F766E' },
  { key: 'Shipped', color: '#2563EB' },
  { key: 'Delivered', color: '#15803D' },
  { key: 'Cancelled', color: '#B42318' },
];

const FILTERS = [
  { id: 'all', label: 'All time' },
  { id: 'today', label: 'Today' },
  { id: 'last7days', label: '7 days' },
  { id: 'last30days', label: '30 days' },
];

const STAT_CARDS = [
  { id: 'total_customers', label: 'Total Customers', description: 'Registered shoppers', Icon: UsersIcon, color: '#0F766E', background: '#E4F3EF', route: 'Customers' },
  { id: 'total_products', label: 'Total Dresses', description: 'Styles in catalog', Icon: ShirtIcon, color: '#3159A5', background: '#EAF0FC', route: 'Products' },
  { id: 'today_sales', label: "Today's Sales", description: 'Billing and orders today', Icon: ReceiptTextIcon, color: '#15803D', background: '#E7F5E9', route: 'Billing' },
  { id: 'dress_stock_value', label: 'Dress Stock Value', description: 'Live inventory value', Icon: ShoppingBagIcon, color: '#A16207', background: '#FBF2D8', route: 'Products' },
  { id: 'active_orders', label: 'Active Orders', description: 'Pending and in progress', Icon: ClipboardListIcon, color: '#0F766E', background: '#E4F3EF', route: 'Orders' },
  { id: 'total_categories', label: 'Dress Categories', description: 'Active collections', Icon: TagsIcon, color: '#7044A5', background: '#F1EAF8', route: 'Categories' },
  { id: 'completed_orders', label: 'Completed Orders', description: 'Delivered dress orders', Icon: CheckCircle2Icon, color: '#2563EB', background: '#EAF0FC', route: 'Orders' },
  { id: 'low_stock_products', label: 'Low Stock Dresses', description: 'At or below 10 units', Icon: TriangleAlertIcon, color: '#B42318', background: '#FCEBE9', route: 'Products' },
];

const QUICK_ACTIONS = [
  { label: 'Add Dress', description: 'Create a product listing', route: 'AddProduct', Icon: ShirtIcon, color: '#004D40' },
  { label: 'All Dresses', description: 'Browse your catalog', route: 'Products', Icon: PackageIcon, color: '#3159A5' },
  { label: 'New Orders', description: 'Review incoming orders', route: 'Orders', Icon: ClipboardListIcon, color: '#0F766E' },
  { label: 'New Bill', description: 'Create a customer bill', route: 'Billing', Icon: ReceiptTextIcon, color: '#15803D' },
  { label: 'Categories', description: 'Manage collections', route: 'Categories', Icon: TagsIcon, color: '#7044A5' },
  { label: 'Customers', description: 'View your shoppers', route: 'Customers', Icon: UsersIcon, color: '#A16207' },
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

function getImageUri(image) {
  if (!image) return null;
  if (/^(https?:|data:|file:|content:)/i.test(image)) return image;
  const origin = API_BASE_URL.replace(/\/api\/?$/i, '');
  return `${origin}/${String(image).replace(/^\/+/, '')}`;
}

function getStatusStyle(status) {
  switch (status) {
    case 'Delivered':
    case 'Completed':
      return { backgroundColor: '#E7F5E9', color: '#15803D' };
    case 'Processing':
      return { backgroundColor: '#E4F3EF', color: '#0F766E' };
    case 'Shipped':
      return { backgroundColor: '#EAF0FC', color: '#3159A5' };
    case 'Cancelled':
      return { backgroundColor: '#FCEBE9', color: '#B42318' };
    default:
      return { backgroundColor: '#FBF2D8', color: '#8A5A00' };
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
  const statWidth = columns === 4 ? '23.8%' : columns === 2 ? '48.5%' : '100%';
  const dateLabel = new Intl.DateTimeFormat('en-IN', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date());

  return (
    <View style={styles.container}>
      <View style={styles.pulseBar}>
        <View style={styles.pulseIcon}>
          <ActivityIcon color={COLORS.surface} size={19} />
        </View>
        <View style={styles.pulseCopy}>
          <Text style={styles.pulseEyebrow}>STUDIO PULSE</Text>
          <Text style={styles.pulseSubtitle}>Live snapshot of your boutique</Text>
        </View>
        <View style={styles.pulseActions}>
          <View style={[styles.liveBadge, hasError && styles.errorBadge]}>
            <View style={[styles.liveDot, hasError && styles.errorDot]} />
            <Text style={styles.liveBadgeText}>
              {hasError ? 'Connection issue' : 'Auto-refresh · 30s'}
            </Text>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Refresh dashboard data"
            disabled={isRefreshing}
            onPress={refreshNow}
            style={({ pressed }) => [styles.refreshButton, pressed && styles.pressed]}
          >
            {isRefreshing ? (
              <ActivityIndicator color={COLORS.surface} size="small" />
            ) : (
              <RefreshCwIcon color={COLORS.surface} size={15} />
            )}
            <Text style={styles.refreshText}>Refresh</Text>
          </Pressable>
        </View>
      </View>

      {hasError ? (
        <View accessibilityRole="alert" style={styles.errorNotice}>
          <TriangleAlertIcon color={COLORS.danger} size={17} />
          <Text style={styles.errorText}>
            {dashboardData
              ? 'Could not refresh right now. Showing the last loaded data.'
              : 'Dashboard data is unavailable. Check your connection and try again.'}
          </Text>
        </View>
      ) : null}

      <View style={styles.hero}>
        <View style={styles.heroCopy}>
          <View style={styles.heroPill}>
            <ShirtIcon color={COLORS.accent} size={13} />
            <Text style={styles.heroPillText}>DRESS STUDIO ADMIN</Text>
          </View>
          <Text style={styles.heroKicker}>Welcome to</Text>
          <Text style={styles.heroTitle}>Fashion Hub</Text>
          <Text style={styles.heroSubtitle}>
            Your boutique catalog, custom orders and billing studio.
          </Text>
          <Text style={styles.heroMotto}>STYLE  ·  CRAFT  ·  ELEGANCE</Text>
        </View>
        <View style={styles.heroAccent} />
        <View style={styles.heroIcon}>
          <ShirtIcon color="#FFFFFF" size={40} strokeWidth={1.5} />
        </View>
      </View>

      <View style={styles.sectionHeader}>
        <View style={styles.sectionIcon}>
          <ChartNoAxesColumnIncreasingIcon color={COLORS.surface} size={18} />
        </View>
        <View style={styles.sectionCopy}>
          <Text style={styles.sectionEyebrow}>LIVE BOUTIQUE OVERVIEW</Text>
          <Text style={styles.sectionTitle}>Dress studio at a glance</Text>
        </View>
        <View style={styles.metricCount}>
          <Text style={styles.metricCountValue}>08</Text>
          <Text style={styles.metricCountLabel}>metrics</Text>
        </View>
      </View>

      <View style={styles.statsGrid}>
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
              style={({ pressed }) => [
                styles.statCard,
                { width: statWidth, borderTopColor: card.color },
                pressed && styles.pressed,
              ]}
            >
              <View style={styles.statHeading}>
                <View style={[styles.statIcon, { backgroundColor: card.background }]}>
                  <Icon color={card.color} size={19} />
                </View>
                <ChevronRightIcon color={COLORS.muted} size={18} />
              </View>
              <Text numberOfLines={1} style={styles.statLabel}>{liveStat?.label || card.label}</Text>
              <Text numberOfLines={1} style={styles.statValue}>{String(value)}</Text>
              <Text numberOfLines={1} style={styles.statDescription}>{liveStat?.trend || card.description}</Text>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.panel}>
        <View style={styles.panelHeading}>
          <View style={styles.panelHeadingLeft}>
            <View style={[styles.panelIcon, styles.panelIconMint]}>
              <ArrowUpRightIcon color={COLORS.primary} size={18} />
            </View>
            <View>
              <Text style={styles.panelTitle}>Quick actions</Text>
              <Text style={styles.panelSubtitle}>Jump into your daily tasks</Text>
            </View>
          </View>
        </View>
        <View style={styles.quickGrid}>
          {QUICK_ACTIONS.map((action) => {
            const Icon = action.Icon;
            return (
              <Pressable
                key={action.route}
                accessibilityRole="button"
                onPress={() => onNavigate?.(action.route)}
                style={({ pressed }) => [styles.quickAction, pressed && styles.pressed]}
              >
                <View style={[styles.quickIcon, { backgroundColor: action.color }]}>
                  <Icon color={COLORS.surface} size={20} />
                </View>
                <View style={styles.quickCopy}>
                  <Text style={styles.quickTitle}>{action.label}</Text>
                  <Text numberOfLines={1} style={styles.quickDescription}>{action.description}</Text>
                </View>
                <ChevronRightIcon color={COLORS.muted} size={17} />
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={[styles.middleGrid, wideLayout && styles.rowGrid]}>
        <View style={[styles.panel, styles.salesPanel, wideLayout && styles.twoThirds]}>
          <View style={styles.panelHeading}>
            <View style={styles.panelHeadingLeft}>
              <View style={[styles.panelIcon, styles.panelIconGreen]}>
                <ReceiptTextIcon color={COLORS.primary} size={18} />
              </View>
              <View style={styles.panelTitleCopy}>
                <Text style={styles.panelTitle}>Dress sales overview</Text>
                <Text style={styles.panelSubtitle}>Revenue for the selected period</Text>
              </View>
            </View>
            <CalendarDaysIcon color={COLORS.muted} size={18} />
          </View>

          <View style={styles.filterRow}>
            {FILTERS.map((filter) => (
              <Pressable
                key={filter.id}
                accessibilityRole="button"
                accessibilityState={{ selected: datePreset === filter.id }}
                onPress={() => setDatePreset(filter.id)}
                style={[
                  styles.filterChip,
                  datePreset === filter.id && styles.filterChipActive,
                ]}
              >
                <Text style={[
                  styles.filterText,
                  datePreset === filter.id && styles.filterTextActive,
                ]}>
                  {filter.label}
                </Text>
              </Pressable>
            ))}
          </View>

          <View style={styles.revenueSummaries}>
            <View style={styles.revenueSummary}>
              <Text style={styles.revenueSummaryLabel}>PERIOD REVENUE</Text>
              <Text numberOfLines={1} style={styles.revenueSummaryValue}>{formatCurrency(revenueTotal)}</Text>
            </View>
            <View style={styles.revenueSummary}>
              <Text style={styles.revenueSummaryLabel}>DAILY AVERAGE</Text>
              <Text numberOfLines={1} style={styles.revenueSummaryValue}>{formatCurrency(averageRevenue)}</Text>
            </View>
            <View style={styles.revenueSummary}>
              <Text style={styles.revenueSummaryLabel}>PEAK PERIOD</Text>
              <Text numberOfLines={1} style={styles.revenueSummaryValue}>
                {peakRevenue ? formatCurrency(peakRevenue.revenue) : '—'}
              </Text>
            </View>
          </View>

          {isLoading && !dashboardData ? (
            <View style={styles.chartEmpty}>
              <ActivityIndicator color={COLORS.primary} />
              <Text style={styles.emptyText}>Loading sales data…</Text>
            </View>
          ) : revenueTrends.length ? (
            <View style={styles.chart}>
              {revenueTrends.slice(-12).map((item, index, visibleItems) => {
                const amount = Number(item.revenue) || 0;
                const height = Math.max(4, Math.round((amount / maxRevenue) * 112));
                const label = item.label || item.month || '';
                return (
                  <View key={`${label}-${index}`} style={styles.chartColumn}>
                    <Text numberOfLines={1} style={styles.chartAmount}>
                      {amount ? compactCurrency(amount) : ''}
                    </Text>
                    <View style={styles.chartBarTrack}>
                      <View style={[styles.chartBar, { height }]} />
                    </View>
                    <Text numberOfLines={1} style={styles.chartLabel}>{label}</Text>
                  </View>
                );
              })}
            </View>
          ) : (
            <View style={styles.chartEmpty}>
              <ReceiptTextIcon color={COLORS.muted} size={24} />
              <Text style={styles.emptyTitle}>No sales recorded</Text>
              <Text style={styles.emptyText}>Choose another period to view sales.</Text>
            </View>
          )}
        </View>

        <View style={[styles.panel, styles.statusPanel, wideLayout && styles.oneThird]}>
          <View style={styles.panelHeading}>
            <View style={styles.panelHeadingLeft}>
              <View style={[styles.panelIcon, styles.panelIconGold]}>
                <ShoppingBagIcon color="#8A5A00" size={18} />
              </View>
              <View>
                <Text style={styles.panelTitle}>Order status</Text>
                <Text style={styles.panelSubtitle}>Fulfillment breakdown</Text>
              </View>
            </View>
          </View>
          <View style={styles.orderTotal}>
            <Text style={styles.orderTotalValue}>
              {dashboardData?.totalOrdersCount ?? orderStatusTotal}
            </Text>
            <Text style={styles.orderTotalLabel}>TOTAL ORDERS</Text>
          </View>
          <View style={styles.statusList}>
            {STATUS_ITEMS.map((item) => {
              const count = Number(orderStatusCounts[item.key]) || 0;
              const percent = orderStatusTotal ? Math.round((count / orderStatusTotal) * 100) : 0;
              return (
                <View key={item.key} style={styles.statusRow}>
                  <View style={styles.statusRowLabels}>
                    <View style={[styles.statusDot, { backgroundColor: item.color }]} />
                    <Text style={styles.statusName}>{item.key}</Text>
                    <Text style={styles.statusCount}>{count}</Text>
                    <Text style={styles.statusPercent}>{percent}%</Text>
                  </View>
                  <View style={styles.statusTrack}>
                    <View style={[styles.statusFill, { width: `${percent}%`, backgroundColor: item.color }]} />
                  </View>
                </View>
              );
            })}
          </View>
        </View>
      </View>

      <View style={[styles.bottomGrid, wideLayout && styles.rowGrid]}>
        <View style={[styles.panel, styles.ordersPanel, wideLayout && styles.twoThirds]}>
          <View style={styles.panelHeading}>
            <View style={styles.panelHeadingLeft}>
              <View style={[styles.panelIcon, styles.panelIconMint]}>
                <ClipboardListIcon color={COLORS.primary} size={18} />
              </View>
              <View style={styles.panelTitleCopy}>
                <Text style={styles.panelTitle}>Recent dress orders</Text>
                <Text style={styles.panelSubtitle}>Latest customer orders</Text>
              </View>
            </View>
            <Pressable
              accessibilityRole="button"
              onPress={() => onNavigate?.('Orders')}
              style={styles.viewAllButton}
            >
              <Text style={styles.viewAllText}>View all</Text>
              <ArrowUpRightIcon color={COLORS.primary} size={14} />
            </Pressable>
          </View>
          {recentOrders.length ? (
            <View style={styles.list}>
              {recentOrders.slice(0, 6).map((order, index) => {
                const badgeStyle = getStatusStyle(order.status);
                return (
                  <Pressable
                    key={order.id || order.rawId || index}
                    accessibilityRole="button"
                    onPress={() => onNavigate?.('Orders')}
                    style={({ pressed }) => [styles.orderRow, pressed && styles.pressed]}
                  >
                    <View style={styles.orderIdentifier}>
                      <Text numberOfLines={1} style={styles.orderId}>{order.id || `#${index + 1}`}</Text>
                      <Text numberOfLines={1} style={styles.orderCustomer}>{order.customer || 'Customer'}</Text>
                    </View>
                    <View style={styles.orderDetails}>
                      <Text style={styles.orderAmount}>{formatCurrency(order.amount)}</Text>
                      <View style={[styles.statusBadge, { backgroundColor: badgeStyle.backgroundColor }]}>
                        <Text style={[styles.statusBadgeText, { color: badgeStyle.color }]}>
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

        <View style={[styles.panel, styles.productsPanel, wideLayout && styles.oneThird]}>
          <View style={styles.panelHeading}>
            <View style={styles.panelTitleCopy}>
              <Text style={styles.panelTitle}>Latest dresses</Text>
              <Text style={styles.panelSubtitle}>Recently added to your catalog</Text>
            </View>
            <Pressable
              accessibilityRole="button"
              onPress={() => onNavigate?.('Products')}
              style={styles.viewAllButton}
            >
              <Text style={styles.viewAllText}>View all</Text>
              <ArrowUpRightIcon color={COLORS.primary} size={14} />
            </Pressable>
          </View>
          {topProducts.length ? (
            <View style={styles.list}>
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

      <View style={styles.updatedAt}>
        <CalendarDaysIcon color={COLORS.muted} size={13} />
        <Text style={styles.updatedAtText}>{dateLabel}</Text>
      </View>
    </View>
  );
}

function EmptyState({ Icon, title, message }) {
  return (
    <View style={styles.emptyState}>
      <View style={styles.emptyIcon}>
        <Icon color={COLORS.secondary} size={21} />
      </View>
      <Text style={styles.emptyTitle}>{title}</Text>
      <Text style={styles.emptyText}>{message}</Text>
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
      style={({ pressed }) => [styles.productRow, pressed && styles.pressed]}
    >
      {hasImage ? (
        <Image
          source={{ uri }}
          style={styles.productImage}
          resizeMode="cover"
          onError={() => setImageFailed(true)}
          accessibilityLabel={product.name || 'Product image'}
        />
      ) : (
        <View style={[styles.productImage, styles.productImageFallback]}>
          <ShirtIcon color={COLORS.primary} size={20} />
        </View>
      )}
      <View style={styles.productCopy}>
        <Text numberOfLines={1} style={styles.productName}>{product.name || 'Untitled dress'}</Text>
        <Text numberOfLines={1} style={styles.productMeta}>
          {product.cat || product.category || 'Dress'}
          {typeof product.stock === 'number' ? ` · ${product.stock} left` : ''}
        </Text>
      </View>
      <Text numberOfLines={1} style={styles.productPrice}>{formatCurrency(product.price)}</Text>
    </Pressable>
  );
}

const compactCurrency = (value) => {
  const amount = Number(value) || 0;
  if (amount === 0) return '₹0';
  if (amount >= 100000) return `₹${(amount / 100000).toFixed(amount % 100000 === 0 ? 0 : 1)}L`;
  if (amount >= 1000) return `₹${(amount / 1000).toFixed(amount >= 10000 || amount % 1000 === 0 ? 0 : 1)}K`;
  return `₹${Math.round(amount)}`;
};

const styles = {
  container: {
    width: '100%',
    gap: 16,
    paddingBottom: 22,
  },
  pulseBar: {
    minHeight: 66,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 13,
    paddingVertical: 10,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  pulseIcon: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: COLORS.primary,
  },
  pulseCopy: { flex: 1, minWidth: 85 },
  pulseEyebrow: { color: COLORS.primary, fontSize: 10, fontWeight: '800', letterSpacing: 1.1 },
  pulseSubtitle: { color: COLORS.muted, fontSize: 10, marginTop: 3 },
  pulseActions: { alignItems: 'flex-end', gap: 6 },
  liveBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 20,
    backgroundColor: COLORS.primary,
  },
  errorBadge: { backgroundColor: COLORS.danger },
  liveDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#C6F6D5' },
  errorDot: { backgroundColor: '#FFFFFF' },
  liveBadgeText: { color: COLORS.surface, fontSize: 9, fontWeight: '700' },
  refreshButton: {
    minHeight: 30,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 10,
    borderRadius: 9,
    backgroundColor: COLORS.primaryDark,
  },
  refreshText: { color: COLORS.surface, fontSize: 10, fontWeight: '700' },
  errorNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    padding: 12,
    borderRadius: 12,
    backgroundColor: '#FCEBE9',
  },
  errorText: { flex: 1, color: COLORS.danger, fontSize: 12, lineHeight: 17 },
  hero: {
    minHeight: 190,
    flexDirection: 'row',
    alignItems: 'center',
    overflow: 'hidden',
    paddingHorizontal: 20,
    paddingVertical: 22,
    borderRadius: 20,
    backgroundColor: COLORS.primaryDark,
  },
  heroCopy: { zIndex: 1, flex: 1 },
  heroPill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  heroPillText: { color: '#F8D982', fontSize: 8, fontWeight: '800', letterSpacing: 1 },
  heroKicker: { color: '#E0EEE9', fontSize: 13, fontWeight: '600', marginTop: 13 },
  heroTitle: { color: '#FFFFFF', fontSize: 30, fontWeight: '800', letterSpacing: -0.5, marginTop: 2 },
  heroSubtitle: { maxWidth: 285, color: '#D4E5DF', fontSize: 12, lineHeight: 18, marginTop: 5 },
  heroMotto: { color: '#F8D982', fontSize: 8, fontWeight: '800', letterSpacing: 1.2, marginTop: 13 },
  heroAccent: {
    position: 'absolute',
    right: -44,
    bottom: -78,
    width: 220,
    height: 220,
    borderWidth: 26,
    borderColor: 'rgba(212,160,23,0.2)',
    borderRadius: 110,
  },
  heroIcon: {
    width: 68,
    height: 68,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  sectionIcon: {
    width: 42,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
    backgroundColor: COLORS.primary,
  },
  sectionCopy: { flex: 1 },
  sectionEyebrow: { color: COLORS.secondary, fontSize: 9, fontWeight: '800', letterSpacing: 1.1 },
  sectionTitle: { color: COLORS.text, fontSize: 16, fontWeight: '800', marginTop: 3 },
  metricCount: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 9,
    paddingVertical: 7,
    borderRadius: 12,
    backgroundColor: '#FBF2D8',
  },
  metricCountValue: { color: COLORS.primaryDark, fontSize: 12, fontWeight: '900' },
  metricCountLabel: { color: COLORS.text, fontSize: 9, fontWeight: '700' },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 10 },
  statCard: {
    minHeight: 144,
    padding: 13,
    borderWidth: 1,
    borderTopWidth: 3,
    borderColor: COLORS.border,
    borderRadius: 16,
    backgroundColor: COLORS.surface,
  },
  statHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  statIcon: { width: 38, height: 38, alignItems: 'center', justifyContent: 'center', borderRadius: 12 },
  statLabel: { color: COLORS.muted, fontSize: 10, fontWeight: '800', letterSpacing: 0.35, marginTop: 12 },
  statValue: { color: COLORS.text, fontSize: 21, fontWeight: '900', marginTop: 4 },
  statDescription: { color: COLORS.muted, fontSize: 10, marginTop: 4 },
  panel: {
    minWidth: 0,
    padding: 15,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 18,
    backgroundColor: COLORS.surface,
  },
  panelHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  panelHeadingLeft: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 10 },
  panelIcon: { width: 38, height: 38, alignItems: 'center', justifyContent: 'center', borderRadius: 12 },
  panelIconMint: { backgroundColor: '#E4F3EF' },
  panelIconGreen: { backgroundColor: '#E7F5E9' },
  panelIconGold: { backgroundColor: '#FBF2D8' },
  panelTitleCopy: { flex: 1, minWidth: 0 },
  panelTitle: { color: COLORS.text, fontSize: 14, fontWeight: '800' },
  panelSubtitle: { color: COLORS.muted, fontSize: 10, marginTop: 3 },
  quickGrid: { gap: 8, marginTop: 13 },
  quickAction: {
    minHeight: 58,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 13,
    backgroundColor: '#FCFDFC',
  },
  quickIcon: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center', borderRadius: 11 },
  quickCopy: { flex: 1, minWidth: 0 },
  quickTitle: { color: COLORS.text, fontSize: 12, fontWeight: '800' },
  quickDescription: { color: COLORS.muted, fontSize: 10, marginTop: 3 },
  middleGrid: { gap: 14 },
  rowGrid: { flexDirection: 'row', alignItems: 'stretch' },
  salesPanel: { flex: 1 },
  twoThirds: { flex: 2 },
  oneThird: { flex: 1 },
  statusPanel: { flex: 1 },
  filterRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 13 },
  filterChip: { paddingHorizontal: 10, paddingVertical: 7, borderRadius: 10, backgroundColor: COLORS.background },
  filterChipActive: { backgroundColor: COLORS.primary },
  filterText: { color: COLORS.muted, fontSize: 10, fontWeight: '700' },
  filterTextActive: { color: COLORS.surface },
  revenueSummaries: { flexDirection: 'row', gap: 7, marginTop: 13 },
  revenueSummary: { flex: 1, minWidth: 0, padding: 8, borderRadius: 10, backgroundColor: COLORS.background },
  revenueSummaryLabel: { color: COLORS.muted, fontSize: 7, fontWeight: '800', letterSpacing: 0.4 },
  revenueSummaryValue: { color: COLORS.primaryDark, fontSize: 12, fontWeight: '900', marginTop: 4 },
  chart: { height: 168, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-around', marginTop: 12, paddingTop: 18 },
  chartColumn: { flex: 1, minWidth: 0, height: '100%', alignItems: 'center', justifyContent: 'flex-end', paddingHorizontal: 2 },
  chartAmount: { width: '100%', color: COLORS.muted, fontSize: 7, textAlign: 'center', marginBottom: 3 },
  chartBarTrack: { width: '75%', height: 116, justifyContent: 'flex-end', overflow: 'hidden', borderRadius: 5, backgroundColor: '#EAF1EE' },
  chartBar: { width: '100%', minHeight: 4, borderRadius: 5, backgroundColor: COLORS.secondary },
  chartLabel: { width: '100%', color: COLORS.muted, fontSize: 8, textAlign: 'center', marginTop: 5 },
  chartEmpty: { minHeight: 150, alignItems: 'center', justifyContent: 'center', gap: 8 },
  emptyTitle: { color: COLORS.text, fontSize: 12, fontWeight: '800', textAlign: 'center' },
  emptyText: { color: COLORS.muted, fontSize: 10, lineHeight: 15, textAlign: 'center' },
  orderTotal: { alignItems: 'center', paddingVertical: 13, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  orderTotalValue: { color: COLORS.primaryDark, fontSize: 28, fontWeight: '900' },
  orderTotalLabel: { color: COLORS.muted, fontSize: 8, fontWeight: '800', letterSpacing: 1, marginTop: 2 },
  statusList: { gap: 12, paddingTop: 13 },
  statusRow: { gap: 6 },
  statusRowLabels: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  statusDot: { width: 8, height: 8, borderRadius: 4 },
  statusName: { flex: 1, color: COLORS.text, fontSize: 10, fontWeight: '600' },
  statusCount: { color: COLORS.text, fontSize: 10, fontWeight: '800' },
  statusPercent: { width: 30, color: COLORS.muted, fontSize: 9, textAlign: 'right' },
  statusTrack: { height: 6, overflow: 'hidden', borderRadius: 4, backgroundColor: COLORS.background },
  statusFill: { height: '100%', borderRadius: 4 },
  bottomGrid: { gap: 14 },
  ordersPanel: { flex: 1 },
  productsPanel: { flex: 1 },
  viewAllButton: { flexDirection: 'row', alignItems: 'center', gap: 3, paddingVertical: 5, paddingLeft: 6 },
  viewAllText: { color: COLORS.primary, fontSize: 10, fontWeight: '800' },
  list: { marginTop: 12 },
  orderRow: {
    minHeight: 57,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  orderIdentifier: { flex: 1, minWidth: 0 },
  orderId: { color: COLORS.primaryDark, fontSize: 11, fontWeight: '800' },
  orderCustomer: { color: COLORS.muted, fontSize: 10, marginTop: 3 },
  orderDetails: { alignItems: 'flex-end', gap: 5 },
  orderAmount: { color: COLORS.text, fontSize: 11, fontWeight: '800' },
  statusBadge: { paddingHorizontal: 7, paddingVertical: 3, borderRadius: 8 },
  statusBadgeText: { fontSize: 8, fontWeight: '800' },
  emptyState: { minHeight: 158, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 14 },
  emptyIcon: { width: 42, height: 42, alignItems: 'center', justifyContent: 'center', borderRadius: 13, backgroundColor: '#E4F3EF', marginBottom: 10 },
  productRow: { minHeight: 60, flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8, borderTopWidth: 1, borderTopColor: COLORS.border },
  productImage: { width: 44, height: 44, borderRadius: 11, backgroundColor: COLORS.background },
  productImageFallback: { alignItems: 'center', justifyContent: 'center' },
  productCopy: { flex: 1, minWidth: 0 },
  productName: { color: COLORS.text, fontSize: 11, fontWeight: '800' },
  productMeta: { color: COLORS.muted, fontSize: 9, marginTop: 4 },
  productPrice: { maxWidth: 82, color: COLORS.primaryDark, fontSize: 11, fontWeight: '900', textAlign: 'right' },
  updatedAt: { alignSelf: 'flex-end', flexDirection: 'row', alignItems: 'center', gap: 5 },
  updatedAtText: { color: COLORS.muted, fontSize: 9 },
  pressed: { opacity: 0.72 },
};