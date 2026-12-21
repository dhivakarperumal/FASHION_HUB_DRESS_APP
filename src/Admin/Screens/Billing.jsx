import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import CreditCardIcon from 'lucide-react-native/icons/credit-card';
import ChevronLeftIcon from 'lucide-react-native/icons/chevron-left';
import ChevronRightIcon from 'lucide-react-native/icons/chevron-right';
import DollarSignIcon from 'lucide-react-native/icons/dollar-sign';
import EyeIcon from 'lucide-react-native/icons/eye';
import GridIcon from 'lucide-react-native/icons/grid-2x2';
import ListIcon from 'lucide-react-native/icons/list';
import PlusIcon from 'lucide-react-native/icons/plus';
import ReceiptTextIcon from 'lucide-react-native/icons/receipt-text';
import SearchIcon from 'lucide-react-native/icons/search';
import ShoppingBagIcon from 'lucide-react-native/icons/shopping-bag';
import XIcon from 'lucide-react-native/icons/x';
import api from '../../api';
import { colors } from '../../theme/colors';

const ITEMS_PER_PAGE = 8;
const STATUS_FILTERS = ['all', 'paid', 'pending', 'overdue'];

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
    : date.toLocaleDateString('en-CA');
}

function getOrders(data) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.orders)) return data.orders;
  if (Array.isArray(data?.data)) return data.data;
  throw new Error('The orders response was not a list.');
}

function normalizeInvoice(order) {
  const amount = Number(order.total_amount);
  const id = order.id ?? order._id ?? order.order_id;
  return {
    raw: order,
    orderId: id,
    id: `#ORD-${id ?? '—'}`,
    createdAt: order.created_at || order.createdAt,
    date: formatDate(order.created_at || order.createdAt),
    customer: order.customer_name || 'Guest Customer',
    amount: Number.isFinite(amount) ? amount : 0,
    status: String(order.payment_status || 'Pending'),
    method: String(order.payment_method || 'Showroom'),
  };
}

function getStatusClass(status) {
  switch (String(status).toLowerCase()) {
    case 'paid':
      return 'border-success/30 bg-success/10 text-success';
    case 'pending':
      return 'border-warning/30 bg-warning/10 text-warning';
    case 'overdue':
      return 'border-danger/30 bg-danger/10 text-danger';
    default:
      return 'border-border bg-background text-muted';
  }
}

function StatCard({ label, value, caption, Icon, iconClass }) {
  return (
    <View className="min-h-[124px] w-full flex-row items-center gap-3 rounded-2xl border border-border bg-surface p-3.5 shadow-sm">
      <View className={`h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${iconClass}`}>
        <Icon color={colors.surface} size={22} strokeWidth={2.2} />
      </View>
      <View className="min-w-0 flex-1">
        <Text numberOfLines={2} className="text-[11px] font-bold text-muted">{label}</Text>
        <Text numberOfLines={1} adjustsFontSizeToFit className="mt-1 text-lg font-black text-text">
          {value}
        </Text>
        <Text numberOfLines={1} className="mt-1 text-[10px] font-medium text-muted">{caption}</Text>
      </View>
    </View>
  );
}

function InvoiceCard({ invoice, onViewOrder }) {
  return (
    <View className="w-full rounded-2xl border border-border bg-surface p-4">
      <View className="flex-row items-start justify-between gap-3">
        <View className="min-w-0 flex-1">
          <Text className="text-sm font-black text-primary">{invoice.id}</Text>
          <Text numberOfLines={1} className="mt-1 text-sm font-bold text-text">
            {invoice.customer}
          </Text>
        </View>
        <View className={`rounded-full border px-2.5 py-1 ${getStatusClass(invoice.status)}`}>
          <Text className="text-[10px] font-bold">{invoice.status}</Text>
        </View>
      </View>

      <View className="mt-4 flex-row items-end justify-between border-t border-border pt-3">
        <View>
          <Text className="text-[10px] font-bold uppercase text-muted">Amount</Text>
          <Text className="mt-1 text-lg font-black text-primary">{formatCurrency(invoice.amount)}</Text>
        </View>
        <View className="items-end">
          <Text className="text-[10px] text-muted">{invoice.date}</Text>
          <Text numberOfLines={1} className="mt-1 text-[10px] font-bold text-muted">
            {invoice.method}
          </Text>
        </View>
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`View order ${invoice.id}`}
        onPress={() => onViewOrder?.(invoice.raw)}
        className="mt-3 h-10 flex-row items-center justify-center gap-2 rounded-xl bg-primary/10"
      >
        <EyeIcon color={colors.primary} size={16} />
        <Text className="text-xs font-bold text-primary">View Details</Text>
      </Pressable>
    </View>
  );
}

function InvoiceTable({ invoices, onViewOrder }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator>
      <View className="min-w-[680px] overflow-hidden rounded-xl border border-border bg-surface">
        <View className="flex-row bg-primary px-3 py-3">
          {[
            ['Order ID', 'w-28'],
            ['Customer', 'w-40'],
            ['Amount', 'w-28'],
            ['Payment', 'w-28'],
            ['Status', 'w-28'],
            ['Date', 'w-28'],
            ['View', 'w-16'],
          ].map(([label, width]) => (
            <Text key={label} className={`${width} text-[10px] font-black uppercase text-secondary`}>
              {label}
            </Text>
          ))}
        </View>
        {invoices.map((invoice, index) => (
          <View
            key={`${invoice.orderId ?? invoice.id}-${index}`}
            className={`flex-row items-center border-t border-border px-3 py-3 ${index % 2 ? 'bg-background' : 'bg-surface'}`}
          >
            <Text numberOfLines={1} className="w-28 text-xs font-bold text-text">{invoice.id}</Text>
            <Text numberOfLines={1} className="w-40 text-xs font-semibold text-text">{invoice.customer}</Text>
            <Text numberOfLines={1} className="w-28 text-xs font-bold text-text">{formatCurrency(invoice.amount)}</Text>
            <Text numberOfLines={1} className="w-28 text-xs text-muted">{invoice.method}</Text>
            <View className="w-28">
              <View className={`self-start rounded-full border px-2 py-1 ${getStatusClass(invoice.status)}`}>
                <Text className="text-[10px] font-bold">{invoice.status}</Text>
              </View>
            </View>
            <Text numberOfLines={1} className="w-28 text-xs text-muted">{invoice.date}</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`View order ${invoice.id}`}
              onPress={() => onViewOrder?.(invoice.raw)}
              className="w-16 items-start"
            >
              <EyeIcon color={colors.primary} size={18} />
            </Pressable>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

export default function Billing({ onNavigate, onViewOrder }) {
  const { width } = useWindowDimensions();
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [viewMode, setViewMode] = useState('table');
  const [statusFilter, setStatusFilter] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);

  const fetchInvoices = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const { data } = await api.get('/orders');
      setInvoices(
        getOrders(data)
          .filter((order) => String(order.order_type || '').toLowerCase() === 'shop')
          .map(normalizeInvoice),
      );
    } catch (error) {
      setLoadError(error?.message || 'Could not load billing orders.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchInvoices();
  }, [fetchInvoices]);

  const filteredInvoices = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    return invoices.filter((invoice) => {
      const matchesSearch = `${invoice.id} ${invoice.customer}`.toLowerCase().includes(query);
      const matchesStatus = statusFilter === 'all'
        || invoice.status.toLowerCase() === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [invoices, searchTerm, statusFilter]);
  const totalPages = Math.ceil(filteredInvoices.length / ITEMS_PER_PAGE);
  const paginatedInvoices = filteredInvoices.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE,
  );
  const todayKey = new Date().toDateString();
  const todayInvoices = invoices.filter((invoice) => {
    const date = new Date(invoice.createdAt);
    return !Number.isNaN(date.getTime()) && date.toDateString() === todayKey;
  });
  const totalAmountToday = todayInvoices.reduce((sum, invoice) => sum + invoice.amount, 0);
  const totalAmount = invoices.reduce((sum, invoice) => sum + invoice.amount, 0);
  const cardWidthClass = width >= 980 ? 'w-[32%]' : 'w-[48.5%]';

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, statusFilter]);

  useEffect(() => {
    if (totalPages > 0 && currentPage > totalPages) setCurrentPage(totalPages);
  }, [currentPage, totalPages]);

  return (
    <View className="w-full gap-4">
      <View className="flex-row flex-wrap justify-between gap-y-3">
        <View className={cardWidthClass}>
          <StatCard
            label="Total Amount"
            value={formatCurrency(totalAmount)}
            caption="Shop orders only"
            Icon={CreditCardIcon}
            iconClass="bg-secondary"
          />
        </View>
        <View className={cardWidthClass}>
          <StatCard
            label="Today Amount"
            value={formatCurrency(totalAmountToday)}
            caption="Shop orders only"
            Icon={DollarSignIcon}
            iconClass="bg-primary"
          />
        </View>
        <View className={cardWidthClass}>
          <StatCard
            label="Order Count Today"
            value={todayInvoices.length}
            caption="Shop orders only"
            Icon={ShoppingBagIcon}
            iconClass="bg-success"
          />
        </View>
      </View>

      <View className="overflow-hidden rounded-2xl border border-border bg-surface p-4">
        <View className="flex-row items-center gap-2">
          <View className="h-11 flex-1 flex-row items-center rounded-xl border border-border bg-background px-3">
            <SearchIcon color={colors.muted} size={17} />
            <TextInput
              accessibilityLabel="Search orders"
              className="ml-2 h-full min-w-0 flex-1 text-sm text-text"
              onChangeText={setSearchTerm}
              placeholder="Order ID or customer..."
              placeholderTextColor={colors.muted}
              value={searchTerm}
            />
            {searchTerm ? (
              <Pressable accessibilityLabel="Clear search" onPress={() => setSearchTerm('')} hitSlop={8}>
                <XIcon color={colors.muted} size={17} />
              </Pressable>
            ) : null}
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Table view"
            onPress={() => setViewMode('table')}
            className={`h-11 w-11 items-center justify-center rounded-xl border ${viewMode === 'table' ? 'border-primary bg-primary/10' : 'border-border bg-surface'}`}
          >
            <ListIcon color={viewMode === 'table' ? colors.primary : colors.muted} size={18} />
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Card view"
            onPress={() => setViewMode('card')}
            className={`h-11 w-11 items-center justify-center rounded-xl border ${viewMode === 'card' ? 'border-primary bg-primary/10' : 'border-border bg-surface'}`}
          >
            <GridIcon color={viewMode === 'card' ? colors.primary : colors.muted} size={18} />
          </Pressable>
        </View>

        <ScrollView horizontal className="mt-3" showsHorizontalScrollIndicator={false}>
          <View className="flex-row gap-2">
            {STATUS_FILTERS.map((status) => {
              const active = statusFilter === status;
              return (
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  key={status}
                  onPress={() => setStatusFilter(status)}
                  className={`rounded-full border px-3.5 py-2 ${active ? 'border-primary bg-primary' : 'border-border bg-background'}`}
                >
                  <Text className={`text-xs font-bold capitalize ${active ? 'text-surface' : 'text-muted'}`}>
                    {status === 'all' ? 'All payments' : status}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </ScrollView>

        <Pressable
          accessibilityRole="button"
          onPress={() => onNavigate?.('CreateBill')}
          className="mt-3 h-11 flex-row items-center justify-center gap-2 rounded-xl bg-primary"
        >
          <PlusIcon color={colors.surface} size={17} />
          <Text className="text-sm font-bold text-surface">Create New Bill</Text>
        </Pressable>
      </View>

      {loading ? (
        <View className="min-h-52 items-center justify-center rounded-2xl border border-border bg-surface">
          <ActivityIndicator color={colors.primary} />
          <Text className="mt-3 text-xs font-semibold text-muted">Loading shop orders…</Text>
        </View>
      ) : loadError ? (
        <View className="min-h-52 items-center justify-center rounded-2xl border border-border bg-surface px-6">
          <Text className="text-center text-sm font-bold text-danger">{loadError}</Text>
          <Pressable onPress={fetchInvoices} className="mt-4 h-11 justify-center rounded-xl bg-primary px-5">
            <Text className="text-xs font-bold text-surface">Try again</Text>
          </Pressable>
        </View>
      ) : filteredInvoices.length === 0 ? (
        <View className="min-h-52 items-center justify-center rounded-2xl border border-border bg-surface px-6">
          <ReceiptTextIcon color={colors.muted} size={28} />
          <Text className="mt-3 text-sm font-bold text-primary">No shop orders found</Text>
          <Text className="mt-1 text-center text-xs text-muted">Try changing your search or payment filter.</Text>
        </View>
      ) : viewMode === 'table' ? (
        <InvoiceTable invoices={paginatedInvoices} onViewOrder={onViewOrder} />
      ) : (
        <View className="gap-3">
          {paginatedInvoices.map((invoice, index) => (
            <InvoiceCard
              key={`${invoice.orderId ?? invoice.id}-${index}`}
              invoice={invoice}
              onViewOrder={onViewOrder}
            />
          ))}
        </View>
      )}

      {totalPages > 1 ? (
        <View className="flex-row flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-surface px-4 py-3">
          <Text className="text-xs font-semibold text-muted">
            Showing {(currentPage - 1) * ITEMS_PER_PAGE + 1}-
            {Math.min(currentPage * ITEMS_PER_PAGE, filteredInvoices.length)} of {filteredInvoices.length}
          </Text>
          <View className="flex-row items-center gap-2">
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Previous page"
              disabled={currentPage === 1}
              onPress={() => setCurrentPage((page) => Math.max(page - 1, 1))}
              className="h-9 w-9 items-center justify-center rounded-lg border border-border disabled:opacity-40"
            >
              <ChevronLeftIcon color={colors.muted} size={17} />
            </Pressable>
            <Text className="min-w-12 text-center text-xs font-bold text-text">
              {currentPage} / {totalPages}
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Next page"
              disabled={currentPage === totalPages}
              onPress={() => setCurrentPage((page) => Math.min(page + 1, totalPages))}
              className="h-9 w-9 items-center justify-center rounded-lg border border-border disabled:opacity-40"
            >
              <ChevronRightIcon color={colors.muted} size={17} />
            </Pressable>
          </View>
        </View>
      ) : null}
    </View>
  );
}