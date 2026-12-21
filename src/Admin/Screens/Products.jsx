import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Modal,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import AlertCircleIcon from 'lucide-react-native/icons/circle-alert';
import BoxIcon from 'lucide-react-native/icons/box';
import CheckCircle2Icon from 'lucide-react-native/icons/circle-check';
import ChevronDownIcon from 'lucide-react-native/icons/chevron-down';
import Edit2Icon from 'lucide-react-native/icons/square-pen';
import EyeIcon from 'lucide-react-native/icons/eye';
import Grid2X2Icon from 'lucide-react-native/icons/grid-2x2';
import ListIcon from 'lucide-react-native/icons/list';
import PackageIcon from 'lucide-react-native/icons/package';
import PlusIcon from 'lucide-react-native/icons/plus';
import RefreshCwIcon from 'lucide-react-native/icons/refresh-cw';
import SearchIcon from 'lucide-react-native/icons/search';
import Trash2Icon from 'lucide-react-native/icons/trash-2';
import api, { API_BASE_URL } from '../../api';
import { colors } from '../../theme/colors';

const ITEMS_PER_PAGE = 10;

const STOCK_OPTIONS = [
  { label: 'All stock', value: '' },
  { label: 'In stock', value: 'in-stock' },
  { label: 'Low stock', value: 'low-stock' },
  { label: 'Out of stock', value: 'out-of-stock' },
];

const PRICE_UPDATE_OPTIONS = [
  { label: 'All price updates', value: '' },
  { label: 'Price updated', value: 'updated' },
  { label: 'Never updated', value: 'not-updated' },
];

const SORT_OPTIONS = [
  { label: 'Newest first', value: 'created_at:desc' },
  { label: 'Name A–Z', value: 'name:asc' },
  { label: 'Price low to high', value: 'final_selling_price:asc' },
  { label: 'Price high to low', value: 'final_selling_price:desc' },
  { label: 'Stock low to high', value: 'total_stock:asc' },
  { label: 'Recently price-updated', value: 'price_updated_at:desc' },
];

function formatCurrency(value) {
  const amount = Number(value);
  return `₹${(Number.isFinite(amount) ? amount : 0).toLocaleString('en-IN', {
    maximumFractionDigits: 0,
  })}`;
}

function getProductImage(product) {
  const origin = API_BASE_URL.replace(/\/api\/?$/i, '');
  const imageFields = [
    product.image_url,
    product.imageUrl,
    product.primary_image,
    product.primaryImage,
    product.image,
    product.img,
    product.product_image_url,
    product.product_image,
    product.productImage,
    product.image_path,
    product.imagePath,
    product.thumbnail_url,
    product.thumbnail,
    product.product_images,
    product.images,
    product.photos,
  ];

  const normalizeImage = (value) => {
    if (Array.isArray(value)) {
      for (const image of value) {
        const normalized = normalizeImage(image);
        if (normalized) return normalized;
      }
      return null;
    }

    if (value && typeof value === 'object') {
      return normalizeImage(
        value.url
        || value.uri
        || value.src
        || value.secure_url
        || value.image_url
        || value.publicUrl
        || value.original_url
        || value.image
        || value.path,
      );
    }

    if (typeof value !== 'string' || !value.trim()) return null;
    const image = value.trim();
    if (image.startsWith('[') || image.startsWith('{')) {
      try {
        return normalizeImage(JSON.parse(image));
      } catch {
        return null;
      }
    }

    if (/^\/\//.test(image)) return `https:${image}`;

    const appHostedImage = image.match(
      /^https?:\/\/(?:localhost|127\.0\.0\.1|10\.0\.2\.2|qdress\.qtechx\.com)(?::\d+)?(\/.*)?$/i,
    );
    if (appHostedImage) return `${origin}${appHostedImage[1] || '/'}`;

    if (/^(https?:|data:|file:|content:|ph:|asset:|blob:)/i.test(image)) {
      return image.replace(/ /g, '%20');
    }

    return `${origin}/${image.replace(/^\/+/, '').replace(/ /g, '%20')}`;
  };

  for (const image of imageFields) {
    const normalized = normalizeImage(image);
    if (normalized) return normalized;
  }

  return null;
}

function getStatusClasses(status) {
  switch (status) {
    case 'Active':
      return 'border-success/30 bg-success/10 text-success';
    case 'Low Stock':
      return 'border-warning/30 bg-warning/10 text-warning';
    case 'Out of Stock':
      return 'border-danger/30 bg-danger/10 text-danger';
    default:
      return 'border-border bg-background text-muted';
  }
}

export default function Products({ onNavigate, onEditProduct, onViewProduct }) {
  const { width } = useWindowDimensions();
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [purityFilter, setPurityFilter] = useState('');
  const [stockFilter, setStockFilter] = useState('');
  const [lastPriceUpdateFilter, setLastPriceUpdateFilter] = useState('');
  const [sortValue, setSortValue] = useState('created_at:desc');
  const [currentPage, setCurrentPage] = useState(1);
  const [viewMode, setViewMode] = useState('list');
  const [products, setProducts] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, totalPages: 1 });
  const [stats, setStats] = useState({ total: 0, active: 0, lowStock: 0, outOfStock: 0 });
  const [filterOptions, setFilterOptions] = useState({ categories: [], purities: [] });
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isRefreshingPrices, setIsRefreshingPrices] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [notice, setNotice] = useState('');
  const [stockProduct, setStockProduct] = useState(null);
  const [newStock, setNewStock] = useState('');
  const [isUpdatingStock, setIsUpdatingStock] = useState(false);
  const [editProduct, setEditProduct] = useState(null);
  const [editName, setEditName] = useState('');
  const [editPrice, setEditPrice] = useState('');
  const [isSavingEdit, setIsSavingEdit] = useState(false);
  const [viewProduct, setViewProduct] = useState(null);
  const requestId = useRef(0);
  const [sortBy, sortOrder] = sortValue.split(':');
  const totalPages = Math.max(1, Number(pagination.totalPages) || 1);
  const statsWidthClass = width >= 980 ? 'w-[23.8%]' : 'w-[48.5%]';
  const productWidthClass = width >= 760 ? 'w-[48.5%]' : 'w-full';

  useEffect(() => {
    const timeout = setTimeout(() => setDebouncedSearch(searchTerm.trim()), 300);
    return () => clearTimeout(timeout);
  }, [searchTerm]);

  const fetchProducts = useCallback(async (showRefreshIndicator = false) => {
    const currentRequestId = ++requestId.current;
    if (showRefreshIndicator) setIsRefreshing(true);
    else setIsLoading(true);
    setErrorMessage('');

    const params = {
      page: currentPage,
      limit: ITEMS_PER_PAGE,
      search: debouncedSearch,
      status: 'All',
      category: categoryFilter,
      purity: purityFilter,
      stockStatus: stockFilter,
      lastPriceUpdate: lastPriceUpdateFilter,
      sortBy,
      sortOrder,
    };

    try {
      const { data } = await api.get('/products/mine', { params });
      if (currentRequestId !== requestId.current) return;

      const nextProducts = Array.isArray(data) ? data : data?.products;
      setProducts(Array.isArray(nextProducts) ? nextProducts : []);
      setPagination(
        Array.isArray(data)
          ? { total: data.length, totalPages: 1 }
          : data?.pagination || { total: 0, totalPages: 1 },
      );
      setStats(
        Array.isArray(data)
          ? { total: data.length, active: 0, lowStock: 0, outOfStock: 0 }
          : data?.stats || { total: 0, active: 0, lowStock: 0, outOfStock: 0 },
      );
      setFilterOptions({
        categories: Array.isArray(data?.filters?.categories) ? data.filters.categories : [],
        purities: Array.isArray(data?.filters?.purities) ? data.filters.purities : [],
      });
    } catch (error) {
      if (currentRequestId !== requestId.current) return;
      setErrorMessage(error?.message || 'Could not load products. Please try again.');
      console.error('Error fetching products:', error);
    } finally {
      if (currentRequestId === requestId.current) {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    }
  }, [
    categoryFilter,
    currentPage,
    debouncedSearch,
    lastPriceUpdateFilter,
    purityFilter,
    sortBy,
    sortOrder,
    stockFilter,
  ]);

  useEffect(() => {
    fetchProducts();
    return () => {
      requestId.current += 1;
    };
  }, [fetchProducts]);

  const resetPageAnd = (setter, value) => {
    setCurrentPage(1);
    setter(value);
  };

  const deleteProduct = (product) => {
    Alert.alert(
      'Delete product?',
      `Are you sure you want to delete ${product.name || 'this product'}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await api.delete(`/products/${product.id}`);
              setNotice('Product removed successfully.');
              fetchProducts();
            } catch (error) {
              setErrorMessage(error?.message || 'Could not delete this product.');
            }
          },
        },
      ],
    );
  };

  const openEdit = (product) => {
    if (onEditProduct) {
      onEditProduct(product);
      return;
    }
    setEditProduct(product);
    setEditName(product.name || '');
    setEditPrice(String(
      product.final_selling_price ?? product.offer_price ?? product.mrp ?? '',
    ));
  };

  const openView = (product) => {
    if (onViewProduct) {
      onViewProduct(product);
      return;
    }
    setViewProduct(product);
  };

  const saveEdit = async () => {
    if (!editProduct) return;
    const name = editName.trim();
    const price = Number(editPrice);
    if (!name || editPrice.trim() === '' || !Number.isFinite(price) || price < 0) {
      setErrorMessage('Enter a product name and a valid non-negative price.');
      return;
    }

    setIsSavingEdit(true);
    try {
      const priceField = editProduct.final_selling_price != null
        ? 'final_selling_price'
        : editProduct.offer_price != null
          ? 'offer_price'
          : 'mrp';
      const updatedProduct = { ...editProduct, name, [priceField]: price };
      await api.put(`/products/${editProduct.id}`, updatedProduct);
      setProducts((current) => current.map((product) => (
        product.id === editProduct.id ? updatedProduct : product
      )));
      setEditProduct(null);
      setNotice('Product updated successfully.');
    } catch (error) {
      setErrorMessage(error?.message || 'Could not update this product.');
    } finally {
      setIsSavingEdit(false);
    }
  };

  const saveStock = async () => {
    const stock = Number(newStock);
    if (!stockProduct || newStock.trim() === '' || !Number.isInteger(stock) || stock < 0) {
      setErrorMessage('Enter a whole number of zero or more for stock.');
      return;
    }

    setIsUpdatingStock(true);
    try {
      const status = stock === 0 ? 'Out of Stock' : stock < 10 ? 'Low Stock' : 'Active';
      const updatedProduct = { ...stockProduct, total_stock: stock, status };
      await api.put(`/products/${stockProduct.id}`, updatedProduct);
      setProducts((current) => current.map((product) => (
        product.id === stockProduct.id ? updatedProduct : product
      )));
      setStockProduct(null);
      setNewStock('');
      setNotice('Stock updated successfully.');
    } catch (error) {
      setErrorMessage(error?.message || 'Could not update stock.');
    } finally {
      setIsUpdatingStock(false);
    }
  };

  const refreshPrices = () => {
    Alert.alert(
      'Refresh product prices?',
      'Recalculate product prices using the active daily rates?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Refresh',
          onPress: async () => {
            setIsRefreshingPrices(true);
            try {
              const { data } = await api.post('/products/recalculate-prices', {
                reason: 'Manual product price refresh',
              });
              setNotice(
                `Price refresh complete: ${data.updated} product${data.updated === 1 ? '' : 's'} updated.`,
              );
              await fetchProducts(true);
            } catch (error) {
              setErrorMessage(error?.message || 'Could not refresh product prices.');
            } finally {
              setIsRefreshingPrices(false);
            }
          },
        },
      ],
    );
  };

  const openStockEditor = (product) => {
    setStockProduct(product);
    setNewStock(String(product.total_stock ?? 0));
  };

  const changePage = (page) => {
    setCurrentPage(Math.max(1, Math.min(page, totalPages)));
  };

  return (
    <View className="w-full gap-4 pb-6">
      <View className="overflow-hidden rounded-[24px] bg-primary-dark p-5">
        <View className="flex-row flex-wrap items-center justify-between gap-4">
          <View className="min-w-0 flex-1">
            <Text className="text-[10px] font-extrabold uppercase tracking-[1.5px] text-accent">
              Product management · Inventory overview
            </Text>
            <Text className="mt-2 text-[26px] font-black text-surface">All Products</Text>
            <Text className="mt-1 text-xs leading-[18px] text-surface/80">
              Manage your catalog, stock levels, pricing and product details.
            </Text>
          </View>
          <Pressable
            accessibilityRole="button"
            onPress={() => onNavigate?.('AddProduct')}
            className="min-h-12 flex-row items-center justify-center gap-2 rounded-xl bg-surface px-4 active:opacity-70"
          >
            <PlusIcon color={colors['primary-dark']} size={18} />
            <Text className="text-xs font-extrabold text-primary-dark">Add Product</Text>
          </Pressable>
        </View>
      </View>

      {notice ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Dismiss success message"
          onPress={() => setNotice('')}
          className="rounded-xl bg-success/10 px-3.5 py-3"
        >
          <Text className="text-xs font-semibold text-success">{notice}</Text>
        </Pressable>
      ) : null}
      {errorMessage ? (
        <View accessibilityRole="alert" className="flex-row items-center gap-2 rounded-xl bg-danger/10 px-3.5 py-3">
          <AlertCircleIcon color={colors.danger} size={17} />
          <Text className="flex-1 text-xs leading-[18px] text-danger">{errorMessage}</Text>
          <Pressable accessibilityRole="button" onPress={() => setErrorMessage('')}>
            <Text className="px-1 text-lg text-danger">×</Text>
          </Pressable>
        </View>
      ) : null}

      <View className="flex-row flex-wrap justify-between gap-y-3">
        <StatCard
          className={statsWidthClass}
          Icon={PackageIcon}
          label="Total Products"
          value={stats.total ?? pagination.total}
          detail="Catalog products"
          iconBgClass="bg-primary"
          glowClass="bg-primary/10"
          borderClass="border-primary/20"
          pillBgClass="bg-primary/10"
          pillTextClass="text-primary"
          dotClass="bg-primary"
        />
        <StatCard
          className={statsWidthClass}
          Icon={CheckCircle2Icon}
          label="Active Products"
          value={stats.active ?? 0}
          detail="Currently active"
          iconBgClass="bg-success"
          glowClass="bg-success/10"
          borderClass="border-success/20"
          pillBgClass="bg-success/10"
          pillTextClass="text-success"
          dotClass="bg-success"
        />
        <StatCard
          className={statsWidthClass}
          Icon={AlertCircleIcon}
          label="Low Stock"
          value={stats.lowStock ?? 0}
          detail="Products running low"
          iconBgClass="bg-warning"
          glowClass="bg-warning/10"
          borderClass="border-warning/20"
          pillBgClass="bg-warning/10"
          pillTextClass="text-warning"
          dotClass="bg-warning"
        />
        <StatCard
          className={statsWidthClass}
          Icon={BoxIcon}
          label="Out of Stock"
          value={stats.outOfStock ?? 0}
          detail="Unavailable products"
          iconBgClass="bg-danger"
          glowClass="bg-danger/10"
          borderClass="border-danger/25"
          pillBgClass="bg-danger/10"
          pillTextClass="text-danger"
          dotClass="bg-danger"
          valueColorClass={Number(stats.outOfStock ?? 0) > 0 ? 'text-danger' : 'text-primary-dark'}
        />
      </View>

      <View className="gap-3 rounded-[18px] border border-border bg-surface p-3.5">
        <View className="h-11 flex-row items-center rounded-xl border border-border bg-background px-3">
          <SearchIcon color={colors.muted} size={17} />
          <TextInput
            accessibilityLabel="Search products by name or SKU"
            value={searchTerm}
            onChangeText={(value) => {
              setSearchTerm(value);
              setCurrentPage(1);
            }}
            placeholder="Search products by name or SKU…"
            placeholderTextColor={colors.muted}
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="search"
            className="ml-2.5 h-full flex-1 text-sm text-text"
          />
        </View>
        <View className="flex-row flex-wrap gap-2">
          <SelectField
            label="Category"
            value={categoryFilter}
            options={[
              { label: 'All categories', value: '' },
              ...filterOptions.categories.map((category) => ({ label: category, value: category })),
            ]}
            onSelect={(value) => resetPageAnd(setCategoryFilter, value)}
          />
          <SelectField
            label="Purity"
            value={purityFilter}
            options={[
              { label: 'All purities', value: '' },
              ...filterOptions.purities.map((purity) => ({ label: purity, value: purity })),
            ]}
            onSelect={(value) => resetPageAnd(setPurityFilter, value)}
          />
          <SelectField
            label="Stock"
            value={stockFilter}
            options={STOCK_OPTIONS}
            onSelect={(value) => resetPageAnd(setStockFilter, value)}
          />
          <SelectField
            label="Price update"
            value={lastPriceUpdateFilter}
            options={PRICE_UPDATE_OPTIONS}
            onSelect={(value) => resetPageAnd(setLastPriceUpdateFilter, value)}
          />
          <SelectField
            label="Sort"
            value={sortValue}
            options={SORT_OPTIONS}
            onSelect={(value) => resetPageAnd(setSortValue, value)}
          />
        </View>
        <View className="flex-row flex-wrap items-center justify-between gap-3 border-t border-border pt-3">
          <Pressable
            accessibilityRole="button"
            disabled={isRefreshingPrices}
            onPress={refreshPrices}
            className="min-h-10 flex-row items-center gap-2 rounded-xl border border-accent/50 bg-accent/10 px-3.5 active:opacity-70 disabled:opacity-50"
          >
            {isRefreshingPrices ? (
              <ActivityIndicator color={colors.primary} size="small" />
            ) : (
              <RefreshCwIcon color={colors.primary} size={16} />
            )}
            <Text className="text-[11px] font-bold text-primary">
              {isRefreshingPrices ? 'Refreshing…' : 'Refresh prices'}
            </Text>
          </Pressable>
          <View className="flex-row items-center rounded-xl border border-border bg-background p-1">
            <ViewToggle
              label="List view"
              active={viewMode === 'list'}
              onPress={() => setViewMode('list')}
              Icon={ListIcon}
            />
            <ViewToggle
              label="Grid view"
              active={viewMode === 'grid'}
              onPress={() => setViewMode('grid')}
              Icon={Grid2X2Icon}
            />
          </View>
        </View>
      </View>

      {isLoading ? (
        <View className="min-h-52 items-center justify-center rounded-2xl border border-border bg-surface">
          <ActivityIndicator color={colors.primary} />
          <Text className="mt-3 text-xs font-semibold text-muted">Loading products…</Text>
        </View>
      ) : products.length ? (
        <>
          <View className={viewMode === 'grid' ? 'flex-row flex-wrap justify-between gap-2.5' : 'gap-2'}>
            {products.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                viewMode={viewMode}
                widthClass={viewMode === 'grid' ? productWidthClass : 'w-full'}
                onView={() => openView(product)}
                onEdit={() => openEdit(product)}
                onStock={() => openStockEditor(product)}
                onDelete={() => deleteProduct(product)}
              />
            ))}
          </View>
          <View className="flex-row flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface px-3.5 py-3">
            <Text className="text-[10px] font-medium text-muted">
              Showing {pagination.total === 0 ? 0 : (currentPage - 1) * ITEMS_PER_PAGE + 1}–{Math.min(currentPage * ITEMS_PER_PAGE, pagination.total)} of {pagination.total} products
            </Text>
            <View className="flex-row items-center gap-1">
              <PageButton label="‹" disabled={currentPage <= 1} onPress={() => changePage(currentPage - 1)} />
              {Array.from({ length: Math.min(totalPages, 5) }, (_, index) => index + 1).map((page) => (
                <PageButton
                  key={page}
                  label={String(page)}
                  selected={page === currentPage}
                  onPress={() => changePage(page)}
                />
              ))}
              <PageButton label="›" disabled={currentPage >= totalPages} onPress={() => changePage(currentPage + 1)} />
            </View>
          </View>
        </>
      ) : (
        <View className="min-h-56 items-center justify-center rounded-2xl border border-border bg-surface px-5">
          <View className="h-14 w-14 items-center justify-center rounded-full bg-primary/10">
            <BoxIcon color={colors.primary} size={27} />
          </View>
          <Text className="mt-3 text-sm font-bold text-text">No products found</Text>
          <Text className="mt-1 text-center text-xs text-muted">Try adjusting your search or filters.</Text>
        </View>
      )}

      {isRefreshing ? (
        <View className="flex-row items-center justify-center gap-2 pb-2">
          <ActivityIndicator color={colors.primary} size="small" />
          <Text className="text-[10px] text-muted">Updating product list…</Text>
        </View>
      ) : null}

      <ProductDialog
        title={viewProduct?.name || 'Product details'}
        visible={Boolean(viewProduct)}
        onClose={() => setViewProduct(null)}
      >
        {viewProduct ? (
          <View className="gap-3">
            <ProductInfo label="Category" value={viewProduct.category || '—'} />
            <ProductInfo label="Price" value={formatCurrency(
              viewProduct.final_selling_price ?? viewProduct.offer_price ?? viewProduct.mrp,
            )} />
            <ProductInfo label="Stock" value={String(viewProduct.total_stock ?? 0)} />
            <ProductInfo label="Status" value={viewProduct.status || '—'} />
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                const product = viewProduct;
                setViewProduct(null);
                openEdit(product);
              }}
              className="mt-2 min-h-11 flex-row items-center justify-center gap-2 rounded-xl bg-primary px-4 active:opacity-70"
            >
              <Edit2Icon color={colors.surface} size={16} />
              <Text className="text-xs font-bold text-surface">Edit product</Text>
            </Pressable>
          </View>
        ) : null}
      </ProductDialog>

      <ProductDialog
        title="Update product"
        visible={Boolean(editProduct)}
        onClose={() => setEditProduct(null)}
      >
        <View className="gap-3">
          {errorMessage ? (
            <Text accessibilityRole="alert" className="text-xs leading-[18px] text-danger">
              {errorMessage}
            </Text>
          ) : null}
          <FormField label="Product name" value={editName} onChangeText={setEditName} />
          <FormField
            label="Price"
            value={editPrice}
            onChangeText={setEditPrice}
            keyboardType="decimal-pad"
          />
          <DialogActions
            primaryLabel={isSavingEdit ? 'Saving…' : 'Save changes'}
            disabled={isSavingEdit}
            onPrimary={saveEdit}
            onCancel={() => setEditProduct(null)}
          />
        </View>
      </ProductDialog>

      <ProductDialog
        title="Update stock"
        visible={Boolean(stockProduct)}
        onClose={() => setStockProduct(null)}
      >
        <View className="gap-3">
          {errorMessage ? (
            <Text accessibilityRole="alert" className="text-xs leading-[18px] text-danger">
              {errorMessage}
            </Text>
          ) : null}
          <Text className="text-xs text-muted">
            {stockProduct?.name} · Current stock: {stockProduct?.total_stock ?? 0}
          </Text>
          <FormField
            label="New stock level"
            value={newStock}
            onChangeText={setNewStock}
            keyboardType="number-pad"
          />
          <DialogActions
            primaryLabel={isUpdatingStock ? 'Updating…' : 'Save stock'}
            disabled={isUpdatingStock}
            onPrimary={saveStock}
            onCancel={() => setStockProduct(null)}
          />
        </View>
      </ProductDialog>
    </View>
  );
}

function StatCard({
  className,
  Icon,
  label,
  value,
  detail,
  iconBgClass,
  glowClass,
  borderClass,
  pillBgClass,
  pillTextClass,
  dotClass,
  valueColorClass = 'text-primary-dark',
}) {
  return (
    <View
      className={`relative min-h-[144px] justify-between overflow-hidden rounded-[22px] border bg-surface p-3.5 shadow-sm ${borderClass} ${className}`}
    >
      <View
        pointerEvents="none"
        className={`absolute -right-7 -top-7 h-24 w-24 rounded-full ${glowClass}`}
      />
      <View
        pointerEvents="none"
        className={`absolute -bottom-8 -right-4 h-16 w-16 rounded-full opacity-60 ${glowClass}`}
      />

      <View className="z-10 flex-row items-center justify-between">
        <View
          className={`h-11 w-11 items-center justify-center rounded-2xl shadow-sm ${iconBgClass}`}
        >
          <Icon color={colors.surface} size={20} strokeWidth={2.2} />
        </View>
      </View>

      <View className="z-10 mt-3.5">
        <Text
          numberOfLines={1}
          className="text-[11px] font-bold uppercase tracking-[0.4px] text-muted"
        >
          {label}
        </Text>
        <Text
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.75}
          className={`mt-1 text-[24px] font-black tracking-tight ${valueColorClass}`}
        >
          {value}
        </Text>
      </View>

      <View
        className={`z-10 mt-2.5 max-w-full flex-row items-center gap-1.5 self-start rounded-full px-2.5 py-1 ${pillBgClass}`}
      >
        <View className={`h-1.5 w-1.5 shrink-0 rounded-full ${dotClass}`} />
        <Text numberOfLines={1} className={`shrink text-[10px] font-bold ${pillTextClass}`}>
          {detail}
        </Text>
      </View>
    </View>
  );
}

function SelectField({ label, value, options, onSelect }) {
  const [visible, setVisible] = useState(false);
  const selectedLabel = options.find((option) => option.value === value)?.label || label;

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${selectedLabel}`}
        onPress={() => setVisible(true)}
        className="min-h-10 max-w-full flex-row items-center gap-2 rounded-xl border border-border bg-background px-3 active:opacity-70"
      >
        <Text numberOfLines={1} className="max-w-[155px] text-[10px] font-semibold text-text">
          {selectedLabel}
        </Text>
        <ChevronDownIcon color={colors.muted} size={14} />
      </Pressable>
      <Modal
        transparent
        visible={visible}
        animationType="slide"
        onRequestClose={() => setVisible(false)}
      >
        <View className="flex-1 justify-end">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close filter options"
            onPress={() => setVisible(false)}
            className="absolute inset-0 bg-black/40"
          />
          <View className="max-h-[70%] rounded-t-[24px] bg-surface px-5 pb-8 pt-3">
            <View className="mb-4 h-1 w-9 self-center rounded-full bg-border" />
            <Text className="mb-3 text-base font-bold text-primary">{label}</Text>
            <ScrollView>
              {options.map((option) => (
                <Pressable
                  key={`${option.label}-${option.value}`}
                  accessibilityRole="button"
                  accessibilityState={{ selected: option.value === value }}
                  onPress={() => {
                    onSelect(option.value);
                    setVisible(false);
                  }}
                  className={`min-h-12 flex-row items-center justify-between border-b border-border px-2 ${
                    option.value === value ? 'bg-primary/5' : ''
                  }`}
                >
                  <Text className={`text-sm ${
                    option.value === value ? 'font-bold text-primary' : 'text-text'
                  }`}>
                    {option.label}
                  </Text>
                  {option.value === value ? <CheckCircle2Icon color={colors.primary} size={17} /> : null}
                </Pressable>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </>
  );
}

function ViewToggle({ label, active, onPress, Icon }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: active }}
      onPress={onPress}
      className={`h-9 w-9 items-center justify-center rounded-lg ${
        active ? 'bg-primary' : 'active:bg-border'
      }`}
    >
      <Icon color={active ? colors.surface : colors.muted} size={17} />
    </Pressable>
  );
}

function ProductCard({ product, viewMode, widthClass, onView, onEdit, onStock, onDelete }) {
  const [imageFailed, setImageFailed] = useState(false);
  const imageUri = getProductImage(product);
  const price = product.final_selling_price ?? product.offer_price ?? product.mrp ?? 0;
  const isGrid = viewMode === 'grid';

  return (
    <View className={`overflow-hidden rounded-2xl border border-border bg-surface ${
      isGrid ? widthClass : 'w-full'
    }`}>
      <View className={`flex-row items-center gap-3 p-3 ${isGrid ? 'flex-col items-stretch' : ''}`}>
        {imageUri && !imageFailed ? (
          <Image
            source={{ uri: imageUri }}
            onError={() => setImageFailed(true)}
            resizeMode="cover"
            accessibilityLabel={product.name || 'Product image'}
            className={isGrid ? 'h-40 w-full rounded-xl bg-background' : 'h-[68px] w-[68px] rounded-xl bg-background'}
          />
        ) : imageUri && imageFailed ? (
          <Image
            source={require('../../Images/logo.jpeg')}
            resizeMode="cover"
            accessibilityLabel="Fashion Hub product image placeholder"
            className={isGrid ? 'h-40 w-full rounded-xl bg-background' : 'h-[68px] w-[68px] rounded-xl bg-background'}
          />
        ) : (
          <View className={`items-center justify-center rounded-xl bg-primary/10 ${
            isGrid ? 'h-40 w-full' : 'h-[68px] w-[68px]'
          }`}>
            <PackageIcon color={colors.primary} size={24} />
          </View>
        )}
        <View className="min-w-0 flex-1">
          <Text numberOfLines={1} className="text-[10px] font-bold uppercase tracking-[0.8px] text-primary">
            {product.category || 'Uncategorized'}
          </Text>
          <Text numberOfLines={2} className="mt-1 text-sm font-extrabold text-text">
            {product.name || 'Unnamed product'}
          </Text>
          <Text numberOfLines={1} className="mt-1 text-[10px] text-muted">
            {product.metal_type ? `Metal: ${product.metal_type} · ` : ''}
            Stock: {product.total_stock ?? 0}
          </Text>
          <View className="mt-2 flex-row flex-wrap items-center justify-between gap-2">
            <Text className="text-sm font-black text-primary-dark">{formatCurrency(price)}</Text>
            <View className={`rounded-lg border px-2 py-1 ${getStatusClasses(product.status)}`}>
              <Text className="text-[9px] font-bold">{product.status || 'Unknown'}</Text>
            </View>
          </View>
        </View>
      </View>
      <View className="flex-row items-center justify-between border-t border-border px-3 py-2">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`View ${product.name || 'product'}`}
          onPress={onView}
          className="min-h-9 flex-row items-center gap-1.5 rounded-lg px-2 active:bg-background"
        >
          <EyeIcon color={colors.primary} size={15} />
          <Text className="text-[10px] font-bold text-primary">View</Text>
        </Pressable>
        <View className="flex-row items-center gap-1">
          <ActionButton label="Edit" Icon={Edit2Icon} color={colors.info} onPress={onEdit} />
          <ActionButton label="Stock" Icon={RefreshCwIcon} color={colors.warning} onPress={onStock} />
          <ActionButton label="Delete" Icon={Trash2Icon} color={colors.danger} onPress={onDelete} />
        </View>
      </View>
    </View>
  );
}

function ActionButton({ label, Icon, color, onPress }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label} product`}
      onPress={onPress}
      className="h-9 w-9 items-center justify-center rounded-lg active:bg-background"
    >
      <Icon color={color} size={16} />
    </Pressable>
  );
}

function PageButton({ label, selected, disabled, onPress }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label === '‹' ? 'Previous page' : label === '›' ? 'Next page' : `Page ${label}`}
      accessibilityState={{ selected, disabled }}
      disabled={disabled}
      onPress={onPress}
      className={`h-9 min-w-9 items-center justify-center rounded-lg px-2 ${
        selected ? 'bg-primary' : 'bg-background active:bg-border'
      } ${disabled ? 'opacity-40' : ''}`}
    >
      <Text className={`text-xs font-bold ${selected ? 'text-surface' : 'text-muted'}`}>{label}</Text>
    </Pressable>
  );
}

function ProductDialog({ title, visible, onClose, children }) {
  return (
    <Modal
      transparent
      visible={visible}
      animationType="fade"
      onRequestClose={onClose}
    >
      <View className="flex-1 items-center justify-center bg-black/50 px-5">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close dialog"
          onPress={onClose}
          className="absolute inset-0"
        />
        <View className="w-full max-w-[440px] rounded-[22px] bg-surface p-5">
          <View className="mb-4 flex-row items-center justify-between gap-3">
            <Text numberOfLines={2} className="flex-1 text-lg font-extrabold text-primary">
              {title}
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close dialog"
              onPress={onClose}
              className="h-8 w-8 items-center justify-center rounded-full bg-background"
            >
              <Text className="text-xl leading-6 text-muted">×</Text>
            </Pressable>
          </View>
          {children}
        </View>
      </View>
    </Modal>
  );
}

function ProductInfo({ label, value }) {
  return (
    <View className="flex-row items-center justify-between border-b border-border py-2">
      <Text className="text-xs text-muted">{label}</Text>
      <Text className="ml-3 text-right text-xs font-bold text-text">{value}</Text>
    </View>
  );
}

function FormField({ label, value, onChangeText, keyboardType = 'default' }) {
  return (
    <View>
      <Text className="mb-1.5 text-[11px] font-bold text-text">{label}</Text>
      <TextInput
        accessibilityLabel={label}
        value={value}
        onChangeText={onChangeText}
        keyboardType={keyboardType}
        className="min-h-11 rounded-xl border border-border bg-background px-3 text-sm text-text"
      />
    </View>
  );
}

function DialogActions({ primaryLabel, disabled, onPrimary, onCancel }) {
  return (
    <View className="mt-1 flex-row gap-2">
      <Pressable
        accessibilityRole="button"
        disabled={disabled}
        onPress={onPrimary}
        className="min-h-11 flex-1 items-center justify-center rounded-xl bg-primary px-3 active:opacity-70 disabled:opacity-50"
      >
        <Text className="text-xs font-bold text-surface">{primaryLabel}</Text>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        onPress={onCancel}
        className="min-h-11 items-center justify-center rounded-xl bg-background px-4 active:opacity-70"
      >
        <Text className="text-xs font-bold text-muted">Cancel</Text>
      </Pressable>
    </View>
  );
}