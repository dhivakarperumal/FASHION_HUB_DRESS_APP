import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AlertCircleIcon from 'lucide-react-native/icons/circle-alert';
import ArrowLeftIcon from 'lucide-react-native/icons/arrow-left';
import BoxIcon from 'lucide-react-native/icons/box';
import CheckCircle2Icon from 'lucide-react-native/icons/circle-check';
import EditIcon from 'lucide-react-native/icons/square-pen';
import GridIcon from 'lucide-react-native/icons/grid-2x2';
import ListIcon from 'lucide-react-native/icons/list';
import RefreshIcon from 'lucide-react-native/icons/refresh-cw';
import SearchIcon from 'lucide-react-native/icons/search';
import TrendingDownIcon from 'lucide-react-native/icons/trending-down';
import XIcon from 'lucide-react-native/icons/x';
import api, { API_BASE_URL } from '../../api';
import { colors } from '../../theme/colors';

const ITEMS_PER_PAGE = 10;

function getStockLevel(product) {
  const stock = Number(product?.total_stock ?? product?.stock ?? product?.total_quantity ?? 0);
  return Number.isFinite(stock) ? Math.max(0, stock) : 0;
}

function deriveStatus(stock) {
  if (stock <= 0) return 'Out of Stock';
  if (stock < 10) return 'Low Stock';
  return 'In Stock';
}

function formatCurrency(value) {
  const amount = Number(value);
  return `₹${(Number.isFinite(amount) ? amount : 0).toLocaleString('en-IN', {
    maximumFractionDigits: 0,
  })}`;
}

function getProductImage(product) {
  const fields = [
    product?.image_url,
    product?.primary_image,
    product?.image,
    product?.thumbnail,
    product?.images,
    product?.variants?.[0]?.images?.[0],
  ];
  for (const field of fields) {
    const value = Array.isArray(field) ? field[0] : field;
    if (typeof value === 'string' && value.trim()) {
      const image = value.trim();
      if (/^https?:\/\//i.test(image)) return image;
      const origin = API_BASE_URL.replace(/\/api\/?$/i, '');
      return `${origin}${image.startsWith('/') ? image : `/${image}`}`;
    }
  }
  return '';
}

function normalizeVariants(product) {
  const source = Array.isArray(product?.variants) ? product.variants : [];
  return source.map((variant) => ({
    color: String(variant.color || variant.colorName || ''),
    colorName: variant.colorName || variant.color || 'Default Shade',
    sizesStock: variant.sizesStock && typeof variant.sizesStock === 'object'
      ? { ...variant.sizesStock }
      : {},
  }));
}

export default function Stock({ onNavigate, onBack, initialStatus = 'All' }) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState(initialStatus);
  const [viewMode, setViewMode] = useState('card');
  const [currentPage, setCurrentPage] = useState(1);
  const [products, setProducts] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, totalPages: 1 });
  const [stats, setStats] = useState({ total: 0, active: 0, lowStock: 0, outOfStock: 0 });
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [variants, setVariants] = useState([]);
  const [variantAdditions, setVariantAdditions] = useState({});
  const [manualStock, setManualStock] = useState('');
  const [fetchingDetail, setFetchingDetail] = useState(false);
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    const timeout = setTimeout(() => setDebouncedSearch(search.trim()), 300);
    return () => clearTimeout(timeout);
  }, [search]);

  useEffect(() => {
    setStatusFilter(initialStatus);
    setCurrentPage(1);
  }, [initialStatus]);

  const fetchProducts = useCallback(async (isRefresh = false) => {
    setLoading(!isRefresh);
    setLoadError('');
    try {
      const { data } = await api.get('/products/mine', {
        params: {
          page: currentPage,
          limit: ITEMS_PER_PAGE,
          search: debouncedSearch,
          status: statusFilter,
        },
      });
      const rows = Array.isArray(data) ? data : data?.products;
      setProducts(Array.isArray(rows) ? rows : []);
      setPagination(Array.isArray(data)
        ? { total: data.length, totalPages: 1 }
        : data?.pagination || { total: 0, totalPages: 1 });
      setStats(Array.isArray(data)
        ? { total: data.length, active: 0, lowStock: 0, outOfStock: 0 }
        : data?.stats || { total: 0, active: 0, lowStock: 0, outOfStock: 0 });
    } catch (error) {
      setLoadError(error?.message || 'Could not load stock details.');
      setProducts([]);
    } finally {
      setLoading(false);
    }
  }, [currentPage, debouncedSearch, statusFilter]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  const filteredProducts = useMemo(() => {
    if (statusFilter === 'All') return products;
    return products.filter((product) => deriveStatus(getStockLevel(product)) === statusFilter);
  }, [products, statusFilter]);

  const totalPages = Math.max(1, Number(pagination.totalPages) || 1);

  const openStockEditor = async (product) => {
    setSelectedProduct(product);
    setVariants(normalizeVariants(product));
    setVariantAdditions({});
    setManualStock('');
    setFetchingDetail(true);
    try {
      const { data } = await api.get(`/products/${product.id}`);
      setSelectedProduct(data);
      setVariants(normalizeVariants(data));
    } catch (error) {
      Alert.alert('Could not load product details', error?.message || 'Showing available stock only.');
    } finally {
      setFetchingDetail(false);
    }
  };

  const closeStockEditor = () => {
    if (updating) return;
    setSelectedProduct(null);
    setVariants([]);
    setVariantAdditions({});
    setManualStock('');
  };

  const setVariantAddition = (color, size, value) => {
    if (value !== '' && (!Number.isSafeInteger(Number(value)) || Number(value) < 0)) return;
    setVariantAdditions((current) => ({
      ...current,
      [color]: {
        ...(current[color] || {}),
        [size]: value,
      },
    }));
  };

  const saveStock = async () => {
    if (!selectedProduct) return;
    const hasVariantSizes = variants.some((variant) =>
      variant.sizesStock && Object.keys(variant.sizesStock).length > 0,
    );
    let addedQuantity = 0;
    const variantAdditionsPayload = [];

    if (hasVariantSizes) {
      variants.forEach((variant) => {
        Object.entries(variant.sizesStock || {}).forEach(([size]) => {
          const quantity = Number(variantAdditions[variant.color]?.[size] || 0);
          if (quantity > 0) {
            addedQuantity += quantity;
            variantAdditionsPayload.push({
              color: variant.color,
              size,
              quantity,
            });
          }
        });
      });
    } else {
      addedQuantity = Number(manualStock);
    }

    if (!Number.isSafeInteger(addedQuantity) || addedQuantity <= 0) {
      Alert.alert('Invalid quantity', 'Enter a whole-number quantity greater than zero.');
      return;
    }

    setUpdating(true);
    try {
      const { data } = await api.patch(`/products/${selectedProduct.id}/stock`, {
        added_quantity: addedQuantity,
        variantAdditions: variantAdditionsPayload,
      });
      const newStock = Number(data?.stock);
      if (!Number.isSafeInteger(newStock)) throw new TypeError('Invalid stock update response.');
      const stockStatus = deriveStatus(newStock);
      setProducts((current) => current.map((product) => (
        product.id === selectedProduct.id
          ? { ...product, total_stock: newStock, total_quantity: newStock, stock: newStock, stock_status: stockStatus }
          : product
      )));
      setSelectedProduct(null);
      setVariants([]);
      setVariantAdditions({});
      setManualStock('');
      Alert.alert('Stock updated', `New stock level: ${newStock}`);
      fetchProducts(true);
    } catch (error) {
      Alert.alert('Could not update stock', error?.message || 'Please try again.');
    } finally {
      setUpdating(false);
    }
  };

  const summaryWidthClass = width >= 980 ? 'w-[23.8%]' : 'w-[48.5%]';
  const statsCards = [
    {
      label: 'Total Products',
      value: stats.total || 0,
      sub: 'All inventory products',
      status: 'All',
      icon: BoxIcon,
      iconBgClass: 'bg-primary',
      glowClass: 'bg-primary/10',
      borderClass: 'border-primary/20',
      activeBorderClass: 'border-2 border-primary',
      pillBgClass: 'bg-primary/10',
      pillTextClass: 'text-primary',
      dotClass: 'bg-primary',
    },
    {
      label: 'Active Products',
      value: stats.active || 0,
      sub: 'Currently available',
      status: 'In Stock',
      icon: CheckCircle2Icon,
      iconBgClass: 'bg-success',
      glowClass: 'bg-success/10',
      borderClass: 'border-success/20',
      activeBorderClass: 'border-2 border-success',
      pillBgClass: 'bg-success/10',
      pillTextClass: 'text-success',
      dotClass: 'bg-success',
    },
    {
      label: 'Out of Stock',
      value: stats.outOfStock || 0,
      sub: 'Unavailable products',
      status: 'Out of Stock',
      icon: AlertCircleIcon,
      iconBgClass: 'bg-danger',
      glowClass: 'bg-danger/10',
      borderClass: 'border-danger/25',
      activeBorderClass: 'border-2 border-danger',
      pillBgClass: 'bg-danger/10',
      pillTextClass: 'text-danger',
      dotClass: 'bg-danger',
    },
    {
      label: 'Low Stock',
      value: stats.lowStock || 0,
      sub: 'Products running low',
      status: 'Low Stock',
      icon: TrendingDownIcon,
      iconBgClass: 'bg-warning',
      glowClass: 'bg-warning/10',
      borderClass: 'border-warning/20',
      activeBorderClass: 'border-2 border-warning',
      pillBgClass: 'bg-warning/10',
      pillTextClass: 'text-warning',
      dotClass: 'bg-warning',
    },
  ];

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
              <Text
                numberOfLines={1}
                className="text-[18px] font-extrabold tracking-tight text-primary-dark"
              >
                Stock
              </Text>
              <Text numberOfLines={1} className="mt-0.5 text-xs text-muted">
                {loading
                  ? 'Manage inventory and stock levels.'
                  : `${Number(stats.total || 0).toLocaleString('en-IN')} products · ${Number(stats.lowStock || 0).toLocaleString('en-IN')} low stock`}
              </Text>
            </View>
          </View>

          <Pressable
            accessibilityLabel="Refresh stock"
            accessibilityRole="button"
            className="h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-border bg-background active:opacity-75 disabled:opacity-50"
            disabled={loading}
            onPress={() => fetchProducts(true)}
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
          <View className="flex-row flex-wrap justify-between gap-y-3">
        {statsCards.map((stat) => {
          const Icon = stat.icon;
          const selected = stat.status !== 'All' && statusFilter === stat.status;
          const isOutOfStockAlert = stat.status === 'Out of Stock' && Number(stat.value) > 0;
          return (
            <Pressable
              key={stat.label}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              onPress={() => {
                setCurrentPage(1);
                setStatusFilter((current) => stat.status === 'All'
                  ? 'All'
                  : current === stat.status ? 'All' : stat.status);
              }}
              className={`relative min-h-[144px] justify-between overflow-hidden rounded-[22px] bg-surface p-3.5 shadow-sm active:scale-[0.98] active:opacity-85 ${summaryWidthClass} ${
                selected ? stat.activeBorderClass : `border ${stat.borderClass}`
              }`}
            >
              <View
                pointerEvents="none"
                className={`absolute -right-7 -top-7 h-24 w-24 rounded-full ${stat.glowClass}`}
              />
              <View
                pointerEvents="none"
                className={`absolute -bottom-8 -right-4 h-16 w-16 rounded-full opacity-60 ${stat.glowClass}`}
              />

              <View className="z-10 flex-row items-center justify-between">
                <View
                  className={`h-11 w-11 items-center justify-center rounded-2xl shadow-sm ${stat.iconBgClass}`}
                >
                  <Icon color={colors.surface} size={20} strokeWidth={2.2} />
                </View>
                {selected ? (
                  <View className={`rounded-full px-2 py-0.5 ${stat.pillBgClass}`}>
                    <Text className={`text-[9px] font-extrabold uppercase tracking-[0.4px] ${stat.pillTextClass}`}>
                      Active
                    </Text>
                  </View>
                ) : null}
              </View>

              <View className="z-10 mt-3.5">
                <Text
                  numberOfLines={1}
                  className="text-[11px] font-bold uppercase tracking-[0.4px] text-muted"
                >
                  {stat.label}
                </Text>
                <Text
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.75}
                  className={`mt-1 text-[24px] font-black tracking-tight ${
                    isOutOfStockAlert ? 'text-danger' : 'text-primary-dark'
                  }`}
                >
                  {Number(stat.value).toLocaleString('en-IN')}
                </Text>
              </View>

              <View
                className={`z-10 mt-2.5 max-w-full flex-row items-center gap-1.5 self-start rounded-full px-2.5 py-1 ${stat.pillBgClass}`}
              >
                <View className={`h-1.5 w-1.5 shrink-0 rounded-full ${stat.dotClass}`} />
                <Text
                  numberOfLines={1}
                  className={`shrink text-[10px] font-bold ${stat.pillTextClass}`}
                >
                  {stat.sub}
                </Text>
              </View>
            </Pressable>
          );
        })}
      </View>

      <View className="mt-4 flex-row items-center gap-2">
        <View className="h-12 flex-1 flex-row items-center rounded-xl border border-border bg-surface px-3">
          <SearchIcon color={colors.muted} size={18} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Search products..."
            placeholderTextColor={colors.muted}
            className="h-12 flex-1 px-3 text-sm text-text"
          />
        </View>
        <Pressable onPress={() => setViewMode((current) => current === 'card' ? 'list' : 'card')} className="h-12 w-12 items-center justify-center rounded-xl border border-border bg-surface">
          {viewMode === 'card'
            ? <ListIcon color={colors.primary} size={18} />
            : <GridIcon color={colors.primary} size={18} />}
        </Pressable>
        <Pressable onPress={() => fetchProducts(true)} className="h-12 w-12 items-center justify-center rounded-xl bg-primary">
          <RefreshIcon color={colors.surface} size={18} />
        </Pressable>
      </View>

      {loading ? (
        <View className="mt-4 min-h-52 items-center justify-center rounded-2xl border border-border bg-surface">
          <ActivityIndicator color={colors.primary} />
          <Text className="mt-3 text-xs font-bold text-muted">Loading stock details...</Text>
        </View>
      ) : loadError ? (
        <View className="mt-4 min-h-52 items-center justify-center rounded-2xl border border-border bg-surface px-6">
          <Text className="text-center text-sm font-bold text-danger">{loadError}</Text>
          <Pressable onPress={() => fetchProducts()} className="mt-4 h-11 justify-center rounded-xl bg-primary px-5">
            <Text className="text-xs font-bold text-surface">Try again</Text>
          </Pressable>
        </View>
      ) : filteredProducts.length === 0 ? (
        <View className="mt-4 min-h-52 items-center justify-center rounded-2xl border border-border bg-surface px-6">
          <BoxIcon color={colors.muted} size={28} />
          <Text className="mt-3 text-sm font-bold text-primary">No stock data found</Text>
          <Text className="mt-1 text-xs text-muted">Try changing your search or stock status.</Text>
        </View>
      ) : (
        <View className={viewMode === 'card' && width >= 700 ? 'mt-4 flex-row flex-wrap gap-3' : 'mt-4 gap-3'}>
          {filteredProducts.map((product) => {
            const stock = getStockLevel(product);
            const status = deriveStatus(stock);
            const imageUri = getProductImage(product);
            return (
              <Pressable
                key={product.id}
                onPress={() => openStockEditor(product)}
                className={`${viewMode === 'card' && width >= 700 ? 'w-[48%]' : 'w-full'} rounded-2xl border border-border bg-surface p-3 active:opacity-75`}
              >
                <View className="flex-row items-center">
                  {imageUri ? (
                    <Image source={{ uri: imageUri }} resizeMode="cover" className="h-[68px] w-[68px] rounded-xl bg-background" />
                  ) : (
                    <View className="h-[68px] w-[68px] items-center justify-center rounded-xl bg-background">
                      <BoxIcon color={colors.primary} size={24} />
                    </View>
                  )}
                  <View className="ml-3 flex-1">
                    <Text numberOfLines={1} className="text-sm font-bold text-text">{product.name || 'Unnamed product'}</Text>
                    <Text numberOfLines={1} className="mt-1 text-[10px] text-muted">
                      {product.category || 'Uncategorized'} · SKU: {product.productId || `FP${String(product.id).padStart(3, '0')}`}
                    </Text>
                    <View className="mt-2 flex-row items-center justify-between">
                      <Text className="text-sm font-black text-primary">{formatCurrency(product.sellingPrice || product.mrp || 0)}</Text>
                      <Text className={`rounded-full px-2.5 py-1 text-[9px] font-bold ${
                        status === 'Out of Stock'
                          ? 'bg-danger/10 text-danger'
                          : status === 'Low Stock'
                            ? 'bg-warning/10 text-warning'
                            : 'bg-success/10 text-success'
                      }`}>{status}</Text>
                    </View>
                  </View>
                </View>
                <View className="mt-3 flex-row items-center justify-between border-t border-border pt-3">
                  <Text className="text-xs text-muted">Available stock</Text>
                  <View className="flex-row items-center gap-2">
                    <Text className="text-lg font-black text-text">{stock}</Text>
                    <View className="h-8 flex-row items-center rounded-lg bg-primary px-2">
                      <EditIcon color={colors.surface} size={13} />
                      <Text className="ml-1 text-[10px] font-bold text-surface">Update</Text>
                    </View>
                  </View>
                </View>
              </Pressable>
            );
          })}
        </View>
      )}

      {totalPages > 1 ? (
        <View className="mt-4 flex-row items-center justify-end gap-2">
          <Pressable disabled={currentPage <= 1} onPress={() => setCurrentPage((page) => Math.max(1, page - 1))} className="h-9 w-9 items-center justify-center rounded-xl border border-border bg-surface disabled:opacity-40">
            <Text className="text-lg text-text">‹</Text>
          </Pressable>
          <Text className="h-9 min-w-16 rounded-xl bg-primary px-3 text-center text-xs leading-9 text-surface">
            {currentPage} / {totalPages}
          </Text>
          <Pressable disabled={currentPage >= totalPages} onPress={() => setCurrentPage((page) => Math.min(totalPages, page + 1))} className="h-9 w-9 items-center justify-center rounded-xl border border-border bg-surface disabled:opacity-40">
            <Text className="text-lg text-text">›</Text>
          </Pressable>
        </View>
      ) : null}
        </View>
      </ScrollView>

      <Modal visible={Boolean(selectedProduct)} transparent animationType="slide" onRequestClose={closeStockEditor} statusBarTranslucent>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} className="flex-1 justify-end">
          <Pressable onPress={closeStockEditor} className="absolute inset-0 bg-black/50" />
          {selectedProduct ? (
            <View className="rounded-t-[26px] bg-surface" style={{ maxHeight: height - insets.top - 12, marginTop: insets.top + 12, paddingBottom: insets.bottom || 16 }}>
              <View className="mt-2 h-1 w-[38px] self-center rounded-full bg-border" />
              <View className="flex-row items-start justify-between px-5 py-4">
                <View className="flex-1 pr-3">
                  <Text className="text-[10px] font-bold uppercase tracking-wider text-primary">Quick Stock Update</Text>
                  <Text numberOfLines={1} className="mt-1 text-lg font-black text-text">{selectedProduct.name}</Text>
                </View>
                <Pressable disabled={updating} onPress={closeStockEditor} className="h-9 w-9 items-center justify-center rounded-full bg-background">
                  <XIcon color={colors.muted} size={18} />
                </Pressable>
              </View>
              {fetchingDetail ? (
                <View className="min-h-52 items-center justify-center">
                  <ActivityIndicator color={colors.primary} />
                  <Text className="mt-3 text-xs font-bold text-muted">Loading variants...</Text>
                </View>
              ) : (
                <ScrollView className="px-5" keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
                  {variants.some((variant) => Object.keys(variant.sizesStock || {}).length > 0) ? (
                    variants.map((variant) => (
                      <View key={`${variant.color}-${variant.colorName}`} className="mb-3 rounded-2xl border border-border bg-background p-3">
                        <Text className="mb-3 text-sm font-bold text-text">{variant.colorName}</Text>
                        <View className="flex-row flex-wrap gap-2">
                          {Object.entries(variant.sizesStock).map(([size, currentQuantity]) => (
                            <View key={size} className="min-w-[46%] flex-1 rounded-xl border border-border bg-surface p-3">
                              <View className="flex-row items-center justify-between">
                                <Text className="text-[10px] font-bold uppercase text-muted">{size}</Text>
                                <Text className="text-[9px] text-muted">Curr: {currentQuantity}</Text>
                              </View>
                              <TextInput
                                value={String(variantAdditions[variant.color]?.[size] ?? '')}
                                onChangeText={(value) => setVariantAddition(variant.color, size, value)}
                                keyboardType="number-pad"
                                placeholder="Add"
                                placeholderTextColor={colors.muted}
                                className="mt-2 h-10 border-b border-border text-base font-black text-text"
                              />
                            </View>
                          ))}
                        </View>
                      </View>
                    ))
                  ) : (
                    <View className="mb-4 rounded-2xl border border-border bg-background p-4">
                      <View className="flex-row items-center justify-between">
                        <Text className="text-xs font-bold uppercase text-muted">Add to current stock</Text>
                        <Text className="text-[10px] font-bold text-muted">Current: {getStockLevel(selectedProduct)}</Text>
                      </View>
                      <View className="mt-3 h-14 flex-row items-center rounded-xl border border-border bg-surface px-4">
                        <BoxIcon color={colors.primary} size={18} />
                        <TextInput
                          value={manualStock}
                          onChangeText={setManualStock}
                          keyboardType="number-pad"
                          placeholder="Enter quantity to add"
                          placeholderTextColor={colors.muted}
                          className="h-14 flex-1 px-3 text-lg font-black text-text"
                        />
                      </View>
                    </View>
                  )}
                </ScrollView>
              )}
              <View className="mt-2 flex-row justify-end gap-2 border-t border-border px-5 py-4">
                <Pressable disabled={updating} onPress={closeStockEditor} className="h-11 justify-center rounded-xl border border-border px-4">
                  <Text className="text-sm font-bold text-text">Cancel</Text>
                </Pressable>
                <Pressable disabled={updating || fetchingDetail} onPress={saveStock} className="h-11 justify-center rounded-xl bg-primary px-5">
                  <Text className="text-sm font-bold text-surface">{updating ? 'Saving...' : 'Save Stock'}</Text>
                </Pressable>
              </View>
            </View>
          ) : null}
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}
