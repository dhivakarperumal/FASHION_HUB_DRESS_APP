import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Pressable,
  Text,
  View,
} from 'react-native';
import CreditCardIcon from 'lucide-react-native/icons/credit-card';
import ChevronLeftIcon from 'lucide-react-native/icons/chevron-left';
import ChevronRightIcon from 'lucide-react-native/icons/chevron-right';
import DollarSignIcon from 'lucide-react-native/icons/dollar-sign';
import EyeIcon from 'lucide-react-native/icons/eye';
import PlusIcon from 'lucide-react-native/icons/plus';
import PrinterIcon from 'lucide-react-native/icons/printer';
import ReceiptTextIcon from 'lucide-react-native/icons/receipt-text';
import GlobalSearchFilter from '../Components/GlobalSearchFilter/GlobalSearchFilter';
import { printOrderReceipt, showOrderPrintError } from '../Orders/orderReceipt';
import { SkeletonList } from '../../Components/Skeleton';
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

function StatCard({ label, value, caption, Icon, iconClass, glowClass, borderClass, pillBgClass, pillTextClass, color }) {
  return (
    <View className={`relative min-h-[144px] w-full justify-between overflow-hidden rounded-[22px] border bg-surface p-3.5 shadow-sm ${borderClass}`}>
      <View pointerEvents="none" className={`absolute -right-7 -top-7 h-24 w-24 rounded-full ${glowClass}`} />
      <View pointerEvents="none" className={`absolute -bottom-8 -right-4 h-16 w-16 rounded-full opacity-60 ${glowClass}`} />

      <View className="z-10 flex-row items-center justify-between">
        <View className={`h-11 w-11 items-center justify-center rounded-2xl shadow-sm ${iconClass}`}>
          <Icon color={colors.surface} size={20} strokeWidth={2.2} />
        </View>
        <View className="h-7 w-7 items-center justify-center rounded-full border border-border/60 bg-surface/90">
          <ChevronRightIcon color={color} size={15} strokeWidth={2.4} />
        </View>
      </View>

      <View className="z-10 mt-3.5">
        <Text numberOfLines={1} className="text-[11px] font-bold uppercase tracking-[0.4px] text-muted">{label}</Text>
        <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} className="mt-1 text-[24px] font-black tracking-tight text-primary-dark">
          {value}
        </Text>
      </View>

      <View className={`z-10 mt-2.5 max-w-full flex-row items-center gap-1.5 self-start rounded-full px-2.5 py-1 ${pillBgClass}`}>
        <View className={`h-1.5 w-1.5 shrink-0 rounded-full ${iconClass}`} />
        <Text numberOfLines={1} className={`shrink text-[10px] font-bold ${pillTextClass}`}>{caption}</Text>
      </View>
    </View>
  );
}

function InvoiceCard({ invoice, onViewOrder }) {
  const printReceipt = async () => {
    try {
      await printOrderReceipt(invoice.raw);
    } catch (error) {
      showOrderPrintError(error);
    }
  };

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

      <View className="mt-3 flex-row gap-2">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`View order ${invoice.id}`}
          onPress={() => onViewOrder?.(invoice.raw)}
          className="h-10 flex-1 flex-row items-center justify-center gap-2 rounded-xl bg-primary/10"
        >
          <EyeIcon color={colors.primary} size={16} />
          <Text className="text-xs font-bold text-primary">View Details</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Print receipt for order ${invoice.id}`}
          onPress={printReceipt}
          className="h-10 flex-row items-center justify-center gap-2 rounded-xl border border-primary/20 bg-primary/5 px-3"
        >
          <PrinterIcon color={colors.primary} size={16} />
          <Text className="text-xs font-bold text-primary">Print</Text>
        </Pressable>
      </View>
    </View>
  );
}

export default function Billing({
  onNavigate,
  onViewOrder,
  refreshRequest = 0,
  onRefreshComplete,
}) {
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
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

  useEffect(() => {
    if (!refreshRequest) return;
    fetchInvoices().finally(() => onRefreshComplete?.());
  }, [fetchInvoices, onRefreshComplete, refreshRequest]);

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
  const cardWidthClass = 'w-[48.5%]';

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
            glowClass="bg-secondary/15"
            borderClass="border-secondary/25"
            pillBgClass="bg-secondary/15"
            pillTextClass="text-secondary-dark"
            color={colors.secondary}
          />
        </View>
        <View className={cardWidthClass}>
          <StatCard
            label="Today Amount"
            value={formatCurrency(totalAmountToday)}
            caption="Shop orders only"
            Icon={DollarSignIcon}
            iconClass="bg-primary"
            glowClass="bg-primary/10"
            borderClass="border-primary/20"
            pillBgClass="bg-primary/10"
            pillTextClass="text-primary"
            color={colors.primary}
          />
        </View>
      </View>

      <View className="overflow-hidden rounded-2xl border border-border bg-surface p-4">
        <GlobalSearchFilter
          value={searchTerm}
          onSearchChange={setSearchTerm}
          fields={[
            {
              key: 'status',
              label: 'Payment status',
              type: 'select',
              options: STATUS_FILTERS.map((status) => ({
                label: status === 'all'
                  ? 'All payments'
                  : status.charAt(0).toUpperCase() + status.slice(1),
                value: status,
              })),
            },
          ]}
          appliedFilters={statusFilter === 'all' ? {} : { status: statusFilter }}
          onApplyFilters={(filters) => setStatusFilter(filters.status || 'all')}
          onResetFilters={() => setStatusFilter('all')}
          filteredCount={filteredInvoices.length}
        />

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
        <SkeletonList variant="compact" count={4} />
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