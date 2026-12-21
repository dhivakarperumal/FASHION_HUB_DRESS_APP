import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import ArrowLeftIcon from 'lucide-react-native/icons/arrow-left';
import ChevronRightIcon from 'lucide-react-native/icons/chevron-right';
import AlertCircleIcon from 'lucide-react-native/icons/circle-alert';
import BarChartIcon from 'lucide-react-native/icons/chart-bar';
import CalendarIcon from 'lucide-react-native/icons/calendar-days';
import ReceiptIcon from 'lucide-react-native/icons/receipt';
import RefreshIcon from 'lucide-react-native/icons/refresh-cw';
import SearchIcon from 'lucide-react-native/icons/search';
import ShirtIcon from 'lucide-react-native/icons/shirt';
import ShoppingBagIcon from 'lucide-react-native/icons/shopping-bag';
import TrendingUpIcon from 'lucide-react-native/icons/trending-up';
import UsersIcon from 'lucide-react-native/icons/users-round';
import api from '../../api';
import { colors } from '../../theme/colors';

const TABS = [
  { id: 'orders', label: 'Orders', icon: ShoppingBagIcon },
  { id: 'billing', label: 'Billing', icon: ReceiptIcon },
  { id: 'sales', label: 'Dress Sales', icon: TrendingUpIcon },
  { id: 'inventory', label: 'Inventory', icon: ShirtIcon },
  { id: 'customers', label: 'Customers', icon: UsersIcon },
];

const PAGE_SIZE = 25;

function formatCurrency(value) {
  const amount = Number(value);
  return `₹${(Number.isFinite(amount) ? amount : 0).toLocaleString('en-IN', {
    maximumFractionDigits: 2,
  })}`;
}

function formatDate(value) {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleDateString('en-IN');
}

function getColumns(type) {
  if (type === 'billing') {
    return [
      ['invoice_no', 'Invoice'], ['customer_name', 'Customer'], ['created_at', 'Date', 'date'],
      ['total_amount', 'Total', 'currency'], ['paid_amount', 'Paid', 'currency'],
      ['balance_due', 'Balance', 'currency'], ['payment_status', 'Status'],
    ];
  }
  if (type === 'sales') {
    return [
      ['product_code', 'Code'], ['product_name', 'Dress'], ['category', 'Category'],
      ['units_sold', 'Units'], ['gross_sales', 'Sales', 'currency'], ['last_sold_at', 'Last Sold', 'date'],
    ];
  }
  if (type === 'inventory') {
    return [
      ['product_code', 'Code'], ['name', 'Dress'], ['category', 'Category'],
      ['stock', 'Stock'], ['stock_value', 'Stock Value', 'currency'], ['stock_health', 'Health'], ['status', 'Status'],
    ];
  }
  if (type === 'customers') {
    return [
      ['customer_name', 'Customer'], ['phone', 'Mobile'], ['email', 'Email'],
      ['orders_count', 'Orders'], ['total_spent', 'Spent', 'currency'], ['balance_due', 'Balance', 'currency'],
      ['customer_status', 'Status'],
    ];
  }
  return [
    ['order_ref', 'Order'], ['customer_name', 'Customer'], ['customer_phone', 'Mobile'],
    ['order_type', 'Type'], ['total_amount', 'Total', 'currency'], ['paid_amount', 'Paid', 'currency'],
    ['payment_status', 'Payment'], ['order_status', 'Status'], ['created_at', 'Date', 'date'],
  ];
}

function getSummaryCards(type, summary) {
  const cards = {
    orders: [
      ['Total Orders', summary.total_orders, 'count'],
      ['Delivered Orders', summary.delivered_orders, 'count'],
      ['Delivered Amount', summary.total_revenue, 'currency'],
      ['Collected', summary.collected_amount, 'currency'],
    ],
    billing: [
      ['Total Bills', summary.total_bills, 'count'],
      ['Billing Amount', summary.total_billing_amount, 'currency'],
      ['Payments Received', summary.total_payments_received, 'currency'],
      ['Pending Balance', summary.pending_payments, 'currency'],
    ],
    sales: [
      ['Dresses Sold', summary.unique_dresses, 'count'],
      ['Units Sold', summary.total_units_sold, 'count'],
      ['Gross Sales', summary.gross_sales, 'currency'],
      ['Avg Unit Price', summary.avg_unit_price, 'currency'],
    ],
    inventory: [
      ['Total Dresses', summary.total_dresses, 'count'],
      ['Stock Units', summary.total_stock_units, 'count'],
      ['Inventory Value', summary.inventory_value, 'currency'],
      ['Low / Out', summary.low_stock_count, 'count'],
    ],
    customers: [
      ['Customers', summary.total_customers, 'count'],
      ['Orders', summary.total_orders, 'count'],
      ['Customer Spend', summary.total_spent, 'currency'],
      ['Outstanding', summary.balance_due, 'currency'],
    ],
  };
  return cards[type] || cards.orders;
}

function displayValue(row, column) {
  const value = row?.[column[0]];
  if (value == null || value === '') return '—';
  if (column[2] === 'currency') return formatCurrency(value);
  if (column[2] === 'date') return formatDate(value);
  if (typeof value === 'number') return value.toLocaleString('en-IN');
  return String(value);
}

export default function Report({ onNavigate, onBack }) {
  const [activeTab, setActiveTab] = useState('orders');
  const [search, setSearch] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [status, setStatus] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('');
  const [page, setPage] = useState(1);
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadReport = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get('/reports', {
        params: {
          type: activeTab,
          search,
          startDate,
          endDate,
          status,
          paymentMethod,
          page,
          pageSize: PAGE_SIZE,
        },
      });
      setReport(data);
    } catch (requestError) {
      setError(requestError?.message || 'Reports could not be loaded.');
      setReport(null);
    } finally {
      setLoading(false);
    }
  }, [activeTab, endDate, page, paymentMethod, search, startDate, status]);

  useEffect(() => {
    const timeout = setTimeout(loadReport, 250);
    return () => clearTimeout(timeout);
  }, [loadReport]);

  const changeTab = (tab) => {
    setActiveTab(tab);
    setStatus('');
    setPaymentMethod('');
    setPage(1);
  };

  const clearFilters = () => {
    setSearch('');
    setStartDate('');
    setEndDate('');
    setStatus('');
    setPaymentMethod('');
    setPage(1);
  };

  const rows = useMemo(() => report?.rows || [], [report]);
  const summary = report?.summary || {};
  const cards = getSummaryCards(activeTab, summary);
  const columns = getColumns(activeTab);
  const totalPages = Number(report?.pagination?.totalPages) || 0;
  const statusBreakdown = useMemo(() => {
    const counts = {};
    rows.forEach((row) => {
      const key = activeTab === 'billing'
        ? row.payment_status
        : activeTab === 'sales'
          ? row.category
          : activeTab === 'inventory'
            ? row.stock_health
            : activeTab === 'customers'
              ? row.customer_status
              : row.order_status;
      const label = String(key || 'Unknown');
      counts[label] = (counts[label] || 0) + 1;
    });
    return Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 6);
  }, [activeTab, rows]);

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
              <Text numberOfLines={1} className="text-[18px] font-extrabold tracking-tight text-primary-dark">
                Reports
              </Text>
              <Text numberOfLines={1} className="mt-0.5 text-xs text-muted">
                {loading ? 'Generating studio analytics.' : `${report?.pagination?.totalRecords ?? 0} records · ${TABS.find((tab) => tab.id === activeTab)?.label || 'Report'}`}
              </Text>
            </View>
          </View>
          <Pressable
            accessibilityLabel="Refresh report"
            accessibilityRole="button"
            disabled={loading}
            onPress={loadReport}
            className="h-10 w-10 items-center justify-center rounded-xl border border-border bg-background active:opacity-75 disabled:opacity-50"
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
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <Pressable
              key={tab.id}
              onPress={() => changeTab(tab.id)}
              className={`mr-2 h-11 flex-row items-center rounded-xl border px-3 ${active ? 'border-primary bg-primary' : 'border-border bg-surface'}`}
            >
              <Icon color={active ? colors.surface : colors.primary} size={16} />
              <Text className={`ml-2 text-xs font-bold ${active ? 'text-surface' : 'text-text'}`}>{tab.label}</Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <View className="mt-4 rounded-2xl border border-border bg-surface p-4">
        <View className="flex-row items-center justify-between">
          <Text className="text-sm font-black text-text">Filters</Text>
          <Pressable onPress={clearFilters}>
            <Text className="text-xs font-bold text-primary">Clear filters</Text>
          </Pressable>
        </View>
        <View className="mt-3 h-12 flex-row items-center rounded-xl border border-border px-3">
          <SearchIcon color={colors.muted} size={16} />
          <TextInput value={search} onChangeText={setSearch} placeholder="Search reports" placeholderTextColor={colors.muted} className="h-12 flex-1 px-3 text-sm text-text" />
        </View>
        <View className="mt-3 gap-3">
          <View className="flex-row items-center rounded-xl border border-border px-3">
            <CalendarIcon color={colors.muted} size={16} />
            <TextInput value={startDate} onChangeText={setStartDate} placeholder="Start date YYYY-MM-DD" placeholderTextColor={colors.muted} className="h-12 flex-1 px-3 text-xs text-text" />
          </View>
          <View className="flex-row items-center rounded-xl border border-border px-3">
            <CalendarIcon color={colors.muted} size={16} />
            <TextInput value={endDate} onChangeText={setEndDate} placeholder="End date YYYY-MM-DD" placeholderTextColor={colors.muted} className="h-12 flex-1 px-3 text-xs text-text" />
          </View>
          <TextInput value={status} onChangeText={setStatus} placeholder="Status (optional)" placeholderTextColor={colors.muted} className="h-12 rounded-xl border border-border px-4 text-sm text-text" />
          {(activeTab === 'orders' || activeTab === 'billing') ? (
            <TextInput value={paymentMethod} onChangeText={setPaymentMethod} placeholder="Payment method (optional)" placeholderTextColor={colors.muted} className="h-12 rounded-xl border border-border px-4 text-sm text-text" />
          ) : null}
        </View>
      </View>

      <View className="mt-4 flex-row flex-wrap justify-between gap-y-3">
        {cards.map(([label, value, kind], index) => {
          const palettes = [
            { color: colors.primary, iconBgClass: 'bg-primary', glowClass: 'bg-primary/10', borderClass: 'border-primary/20', pillBgClass: 'bg-primary/10', pillTextClass: 'text-primary' },
            { color: colors.success, iconBgClass: 'bg-success', glowClass: 'bg-success/10', borderClass: 'border-success/20', pillBgClass: 'bg-success/10', pillTextClass: 'text-success' },
            { color: colors.info, iconBgClass: 'bg-info', glowClass: 'bg-info/10', borderClass: 'border-info/20', pillBgClass: 'bg-info/10', pillTextClass: 'text-info' },
            { color: colors.warning, iconBgClass: 'bg-warning', glowClass: 'bg-warning/10', borderClass: 'border-warning/20', pillBgClass: 'bg-warning/10', pillTextClass: 'text-warning' },
          ];
          const palette = palettes[index % palettes.length];
          const Icon = TABS.find((tab) => tab.id === activeTab)?.icon || BarChartIcon;
          return (
            <View
              key={label}
              className={`relative min-h-[144px] justify-between overflow-hidden rounded-[22px] border bg-surface p-3.5 shadow-sm w-[48.5%] ${palette.borderClass}`}
            >
              <View pointerEvents="none" className={`absolute -right-7 -top-7 h-24 w-24 rounded-full ${palette.glowClass}`} />
              <View pointerEvents="none" className={`absolute -bottom-8 -right-4 h-16 w-16 rounded-full opacity-60 ${palette.glowClass}`} />

              <View className="z-10 flex-row items-center justify-between">
                <View className={`h-11 w-11 items-center justify-center rounded-2xl shadow-sm ${palette.iconBgClass}`}>
                  <Icon color={colors.surface} size={20} strokeWidth={2.2} />
                </View>
                <View className="h-7 w-7 items-center justify-center rounded-full border border-border/60 bg-surface/90">
                  <ChevronRightIcon color={palette.color} size={15} strokeWidth={2.4} />
                </View>
              </View>

              <View className="z-10 mt-3.5">
                <Text numberOfLines={1} className="text-[11px] font-bold uppercase tracking-[0.4px] text-muted">{label}</Text>
                <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} className="mt-1 text-[24px] font-black tracking-tight text-primary-dark">
                  {kind === 'currency' ? formatCurrency(value) : Number(value || 0).toLocaleString('en-IN')}
                </Text>
              </View>

              <View className={`z-10 mt-2.5 max-w-full flex-row items-center gap-1.5 self-start rounded-full px-2.5 py-1 ${palette.pillBgClass}`}>
                <View className={`h-1.5 w-1.5 shrink-0 rounded-full ${palette.iconBgClass}`} />
                <Text numberOfLines={1} className={`shrink text-[10px] font-bold ${palette.pillTextClass}`}>
                  {kind === 'currency' ? 'Report amount' : 'Report count'}
                </Text>
              </View>
            </View>
          );
        })}
      </View>

      {statusBreakdown.length > 0 ? (
        <View className="mt-4 rounded-2xl border border-border bg-surface p-4">
          <Text className="text-sm font-black text-text">Status breakdown</Text>
          <Text className="mt-1 text-[11px] text-muted">Records on this page</Text>
          {statusBreakdown.map(([label, count]) => (
            <View key={label} className="mt-3">
              <View className="flex-row justify-between">
                <Text numberOfLines={1} className="flex-1 text-xs text-text">{label}</Text>
                <Text className="text-xs font-bold text-primary">{count}</Text>
              </View>
              <View className="mt-1 h-2 overflow-hidden rounded-full bg-background">
                <View className="h-2 rounded-full bg-primary" style={{ width: `${Math.max(8, (count / Math.max(...statusBreakdown.map((entry) => entry[1]))) * 100)}%` }} />
              </View>
            </View>
          ))}
        </View>
      ) : null}

      <View className="mt-4 overflow-hidden rounded-2xl border border-border bg-surface">
        <View className="flex-row items-center justify-between border-b border-border px-4 py-4">
          <View>
            <Text className="text-sm font-black text-text">{TABS.find((tab) => tab.id === activeTab)?.label} records</Text>
            <Text className="mt-1 text-[11px] text-muted">{report?.pagination?.totalRecords ?? 0} records</Text>
          </View>
          <Pressable onPress={loadReport} className="h-9 w-9 items-center justify-center rounded-xl bg-background">
            <RefreshIcon color={colors.primary} size={16} />
          </Pressable>
        </View>

        {loading ? (
          <View className="min-h-52 items-center justify-center">
            <ActivityIndicator color={colors.primary} />
          </View>
        ) : error ? (
          <View className="min-h-52 items-center justify-center px-6">
            <AlertCircleIcon color={colors.danger} size={28} />
            <Text className="mt-3 text-center text-sm font-bold text-danger">{error}</Text>
          </View>
        ) : rows.length === 0 ? (
          <View className="min-h-52 items-center justify-center px-6">
            <BarChartIcon color={colors.muted} size={28} />
            <Text className="mt-3 text-sm font-bold text-primary">No records match these filters</Text>
          </View>
        ) : (
          <View className="gap-3 p-3">
            {rows.map((row, index) => (
              <View key={`${row.id || row.order_ref || row.invoice_no || index}-${index}`} className="rounded-xl border border-border bg-background p-3">
                {columns.map((column) => (
                  <View key={column[0]} className="flex-row justify-between gap-3 py-1">
                    <Text className="w-[38%] text-[10px] font-bold text-muted">{column[1]}</Text>
                    <Text className="flex-1 text-right text-xs font-semibold text-text">{displayValue(row, column)}</Text>
                  </View>
                ))}
              </View>
            ))}
          </View>
        )}

        {totalPages > 0 ? (
          <View className="flex-row items-center justify-between border-t border-border px-4 py-3">
            <Text className="text-[11px] text-muted">Page {page} of {totalPages}</Text>
            <View className="flex-row gap-2">
              <Pressable disabled={page <= 1 || loading} onPress={() => setPage((current) => Math.max(1, current - 1))} className="h-9 items-center justify-center rounded-lg border border-border px-3 disabled:opacity-40">
                <Text className="text-xs font-bold text-text">Previous</Text>
              </Pressable>
              <Pressable disabled={page >= totalPages || loading} onPress={() => setPage((current) => Math.min(totalPages, current + 1))} className="h-9 items-center justify-center rounded-lg border border-border px-3 disabled:opacity-40">
                <Text className="text-xs font-bold text-text">Next</Text>
              </Pressable>
            </View>
          </View>
        ) : null}
      </View>
        </View>
      </ScrollView>
    </View>
  );
}
