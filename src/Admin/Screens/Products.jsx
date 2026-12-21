import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Modal,
  Pressable,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import Alert from '../../Components/CustomAlert';
import AlertCircleIcon from 'lucide-react-native/icons/circle-alert';
import BoxIcon from 'lucide-react-native/icons/box';
import CheckCircle2Icon from 'lucide-react-native/icons/circle-check';
import Edit2Icon from 'lucide-react-native/icons/square-pen';
import EyeIcon from 'lucide-react-native/icons/eye';
import Grid2X2Icon from 'lucide-react-native/icons/grid-2x2';
import ListIcon from 'lucide-react-native/icons/list';
import MinusIcon from 'lucide-react-native/icons/minus';
import PackageIcon from 'lucide-react-native/icons/package';
import PlusIcon from 'lucide-react-native/icons/plus';
import Trash2Icon from 'lucide-react-native/icons/trash-2';
import GlobalSearchFilter from '../Components/GlobalSearchFilter/GlobalSearchFilter';
import { SkeletonList } from '../../Components/Skeleton';
import api, { API_BASE_URL } from '../../api';
import { colors } from '../../theme/colors';

const PRODUCTS_PER_REQUEST = 100;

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

export default function Products({
  onNavigate,
  onEditProduct,
  onViewProduct,
  refreshRequest = 0,
  onRefreshComplete,
}) {
  const { width } = useWindowDimensions();
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [stockFilter, setStockFilter] = useState('');
  const [lastPriceUpdateFilter, setLastPriceUpdateFilter] = useState('');
  const [sortValue, setSortValue] = useState('created_at:desc');
  const [viewMode, setViewMode] = useState('list');
  const [products, setProducts] = useState([]);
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
      search: debouncedSearch,
      status: 'All',
      category: categoryFilter,
      stockStatus: stockFilter,
      lastPriceUpdate: lastPriceUpdateFilter,
      sortBy,
      sortOrder,
    };

    try {
      let page = 1;
      let totalPages = 1;
      let firstPageData;
      const allProducts = [];

      do {
        const { data } = await api.get('/products/mine', {
          params: { ...params, page, limit: PRODUCTS_PER_REQUEST },
        });
        if (currentRequestId !== requestId.current) return;

        if (Array.isArray(data)) {
          allProducts.push(...data);
          break;
        }

        if (page === 1) firstPageData = data;
        const pageProducts = Array.isArray(data?.products) ? data.products : [];
        allProducts.push(...pageProducts);
        totalPages = Math.max(1, Number(data?.pagination?.totalPages) || 1);
        page += 1;
      } while (page <= totalPages);

      if (currentRequestId !== requestId.current) return;
      setProducts(allProducts);
      setStats({
        total: Number.isFinite(Number(firstPageData?.stats?.total))
          ? Number(firstPageData.stats.total)
          : allProducts.length,
        active: Number(firstPageData?.stats?.active) || 0,
        lowStock: Number(firstPageData?.stats?.lowStock) || 0,
        outOfStock: Number(firstPageData?.stats?.outOfStock) || 0,
      });
      setFilterOptions({
        categories: Array.isArray(firstPageData?.filters?.categories)
          ? firstPageData.filters.categories
          : [],
        purities: Array.isArray(firstPageData?.filters?.purities)
          ? firstPageData.filters.purities
          : [],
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
    debouncedSearch,
    lastPriceUpdateFilter,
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

  useEffect(() => {
    if (!refreshRequest) return;
    fetchProducts(true).finally(() => onRefreshComplete?.());
  }, [fetchProducts, onRefreshComplete, refreshRequest]);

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

  const adjustStock = (delta) => {
    setNewStock((current) => {
      const value = Number(current);
      const stock = Number.isSafeInteger(value) && value >= 0 ? value : 0;
      return String(Math.max(0, stock + delta));
    });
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
  const canDecreaseStock = Number.isSafeInteger(Number(newStock)) && Number(newStock) > 0;

  return (
    <View className="w-full gap-4 pb-6">
   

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
          value={stats.total}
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
        <GlobalSearchFilter
          value={searchTerm}
          onSearchChange={setSearchTerm}
          fields={[
            {
              key: 'category',
              label: 'Category',
              type: 'select',
              options: [
                { label: 'All categories', value: '' },
                ...filterOptions.categories.map((category) => ({ label: category, value: category })),
              ],
            },
            { key: 'stockStatus', label: 'Stock', type: 'select', options: STOCK_OPTIONS },
            { key: 'lastPriceUpdate', label: 'Price update', type: 'select', options: PRICE_UPDATE_OPTIONS },
            { key: 'sort', label: 'Sort', type: 'select', options: SORT_OPTIONS },
          ]}
          appliedFilters={{
            ...(categoryFilter ? { category: categoryFilter } : {}),
            ...(stockFilter ? { stockStatus: stockFilter } : {}),
            ...(lastPriceUpdateFilter ? { lastPriceUpdate: lastPriceUpdateFilter } : {}),
            ...(sortValue !== 'created_at:desc' ? { sort: sortValue } : {}),
          }}
          onApplyFilters={(filters) => {
            setCategoryFilter(filters.category || '');
            setStockFilter(filters.stockStatus || '');
            setLastPriceUpdateFilter(filters.lastPriceUpdate || '');
            setSortValue(filters.sort || 'created_at:desc');
          }}
          onResetFilters={() => {
            setCategoryFilter('');
            setStockFilter('');
            setLastPriceUpdateFilter('');
            setSortValue('created_at:desc');
          }}

        />

      </View>

      {isLoading ? (
        <SkeletonList
          variant="adminProduct"
          layout={viewMode === 'grid' ? 'grid' : 'list'}
          count={4}
        />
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
          <View className="flex-row items-end gap-2">
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Decrease stock"
              disabled={isUpdatingStock || !canDecreaseStock}
              onPress={() => adjustStock(-1)}
              className="mb-0.5 h-11 w-11 items-center justify-center rounded-xl border border-border bg-background disabled:opacity-40"
            >
              <MinusIcon color={colors.primary} size={17} />
            </Pressable>
            <View className="flex-1">
              <FormField
                label="New stock level"
                value={newStock}
                onChangeText={setNewStock}
                keyboardType="number-pad"
              />
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Increase stock"
              disabled={isUpdatingStock}
              onPress={() => adjustStock(1)}
              className="mb-0.5 h-11 w-11 items-center justify-center rounded-xl border border-border bg-background disabled:opacity-40"
            >
              <PlusIcon color={colors.primary} size={17} />
            </Pressable>
          </View>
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
  const imageSizeClass = isGrid ? 'h-44 w-full' : 'h-[92px] w-[88px]';
  const statusClass = getStatusClasses(product.status);

  return (
    <View className={`overflow-hidden rounded-[20px] border border-[#E9DDD7] bg-surface shadow-sm ${
      isGrid ? widthClass : 'w-full'
    }`}>
      <View className={`gap-3 p-3 ${isGrid ? '' : 'flex-row items-center'}`}>
        <View className={`relative shrink-0 overflow-hidden rounded-[15px] bg-[#F6ECE8] ${imageSizeClass}`}>
          {imageUri && !imageFailed ? (
            <Image
              source={{ uri: imageUri }}
              onError={() => setImageFailed(true)}
              resizeMode="cover"
              accessibilityLabel={product.name || 'Product image'}
              className="h-full w-full"
            />
          ) : (
            <View className="h-full w-full items-center justify-center">
              <View className="h-11 w-11 items-center justify-center rounded-2xl bg-white/80">
                <PackageIcon color={colors.primary} size={23} strokeWidth={1.7} />
              </View>
            </View>
          )}
          {isGrid ? (
            <View className="absolute left-2 top-2 max-w-[70%] rounded-full border border-white/60 bg-white/90 px-2.5 py-1">
              <Text numberOfLines={1} className="text-[9px] font-bold uppercase tracking-[0.5px] text-primary">
                {product.category || 'Uncategorized'}
              </Text>
            </View>
          ) : null}
          {isGrid ? (
            <View className={`absolute right-2 top-2 rounded-full border px-2 py-1 ${statusClass}`}>
              <Text numberOfLines={1} className="text-[9px] font-bold">
                {product.status || 'Unknown'}
              </Text>
            </View>
          ) : null}
        </View>

        <View className="min-w-0 flex-1">
          {!isGrid ? (
            <View className="mb-1.5 flex-row items-center justify-between gap-2">
              <Text numberOfLines={1} className="min-w-0 flex-1 text-[9px] font-bold uppercase tracking-[0.7px] text-primary">
                {product.category || 'Uncategorized'}
              </Text>
              <View className={`shrink-0 rounded-full border px-2 py-1 ${statusClass}`}>
                <Text numberOfLines={1} className="text-[9px] font-bold">
                  {product.status || 'Unknown'}
                </Text>
              </View>
            </View>
          ) : null}
          <Text numberOfLines={2} className="text-[14px] font-extrabold leading-[19px] text-text">
            {product.name || 'Unnamed product'}
          </Text>
          {product.metal_type ? (
            <View className="mt-1.5 flex-row items-center gap-1.5">
              <View className="h-1 w-1 rounded-full bg-secondary" />
              <Text numberOfLines={1} className="min-w-0 flex-1 text-[10px] text-muted">
                Metal: {product.metal_type}
              </Text>
            </View>
          ) : null}
          <View className="mt-3 flex-row items-end justify-between gap-2">
            <View className="min-w-0 flex-1">
              <Text className="text-[8px] font-bold uppercase tracking-[0.8px] text-muted">
                Selling price
              </Text>
              <Text numberOfLines={1} adjustsFontSizeToFit className="mt-0.5 text-[18px] font-black text-primary-dark">
                {formatCurrency(price)}
              </Text>
            </View>
            <View className="items-end rounded-xl bg-[#FBF6F0] px-2.5 py-1.5">
              <Text className="text-[8px] font-bold uppercase tracking-[0.7px] text-muted">
                Stock
              </Text>
              <Text className="mt-0.5 text-[11px] font-extrabold text-text">
                {product.total_stock ?? 0} pcs
              </Text>
            </View>
          </View>
        </View>
      </View>
      <View className="flex-row items-center border-t border-[#F0E7E1] bg-[#FFFCFA] px-2 py-2">
        <ActionButton
          label={`View ${product.name || 'product'}`}
          Icon={EyeIcon}
          color={colors.primary}
          onPress={onView}
        />
        <ActionButton label="Edit" Icon={Edit2Icon} color={colors.info} onPress={onEdit} />
        <ActionButton
          label="Stock Update"
          Icon={PackageIcon}
          color={colors.warning}
          onPress={onStock}
        />
        <ActionButton label="Delete" Icon={Trash2Icon} color={colors.danger} onPress={onDelete} />
      </View>
    </View>
  );
}

function ActionButton({ label, Icon, color, onPress }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label.includes('View ') ? label : `${label} product`}
      onPress={onPress}
      className="min-h-10 flex-1 items-center justify-center rounded-xl active:bg-[#F5EBE7]"
    >
      <View className="h-8 w-8 items-center justify-center rounded-xl bg-[#F7F0EC]">
        <Icon color={color} size={17} strokeWidth={1.9} />
      </View>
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