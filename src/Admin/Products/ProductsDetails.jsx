import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Linking,
  Pressable,
  ScrollView,
  Share,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import Alert from '../../Components/CustomAlert';
import ActivityIcon from 'lucide-react-native/icons/activity';
import BookmarkIcon from 'lucide-react-native/icons/bookmark';
import ChevronLeftIcon from 'lucide-react-native/icons/chevron-left';
import ChevronRightIcon from 'lucide-react-native/icons/chevron-right';
import DollarSignIcon from 'lucide-react-native/icons/dollar-sign';
import EditIcon from 'lucide-react-native/icons/square-pen';
import ExternalLinkIcon from 'lucide-react-native/icons/external-link';
import GridIcon from 'lucide-react-native/icons/grid-2x2';
import ImageIcon from 'lucide-react-native/icons/image';
import InfoIcon from 'lucide-react-native/icons/info';
import PackageIcon from 'lucide-react-native/icons/package';
import RefreshIcon from 'lucide-react-native/icons/refresh-cw';
import ShareIcon from 'lucide-react-native/icons/share-2';
import StarIcon from 'lucide-react-native/icons/star';
import TrashIcon from 'lucide-react-native/icons/trash-2';
import ImagePageHeader from '../Commencomponents/ImagePageHeader';
import useAdminRefresh from '../hooks/useAdminRefresh';
import { SkeletonList } from '../../Components/Skeleton';
import api, { API_BASE_URL } from '../../api';
import { colors } from '../../theme/colors';

const TABS = [
  { id: 'information', label: 'Information', Icon: InfoIcon },
  { id: 'pricing', label: 'Pricing & Stock', Icon: DollarSignIcon },
  { id: 'images', label: 'Images', Icon: ImageIcon },
  { id: 'variants', label: 'Variants', Icon: GridIcon },
  { id: 'specifications', label: 'Specifications', Icon: PackageIcon },
  { id: 'additional', label: 'Additional', Icon: BookmarkIcon },
  { id: 'reviews', label: 'Reviews', Icon: StarIcon },
  { id: 'activity', label: 'Activity', Icon: ActivityIcon },
];

function getProductId(product) {
  const id = product?.id ?? product?._id ?? product?.product_id;
  return id == null || id === '' ? '' : String(id);
}

function parseArray(value) {
  if (Array.isArray(value)) return value;
  if (typeof value !== 'string' || !value.trim()) return [];
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function imagePath(image) {
  if (typeof image === 'string') return image;
  return image?.url || image?.path || image?.src || image?.uri || image?.image_url || '';
}

function assetUrl(path) {
  if (typeof path !== 'string' || !path.trim()) return '';
  const image = path.trim();
  const origin = API_BASE_URL.replace(/\/api\/?$/i, '');
  if (/^\/\//.test(image)) return `https:${image}`;
  if (/^(https?:|data:|file:|content:|ph:|asset:|blob:)/i.test(image)) {
    const localImage = image.match(
      /^https?:\/\/(?:localhost|127\.0\.0\.1|10\.0\.2\.2|qdress\.qtechx\.com)(?::\d+)?(\/.*)?$/i,
    );
    if (localImage) return `${origin}${localImage[1] || '/'}`;
    return image.replace(/ /g, '%20');
  }
  return `${origin}/${image.replace(/^\/+/, '').replace(/ /g, '%20')}`;
}

function displayValue(value) {
  if (value == null || value === '') return '';
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (Array.isArray(value)) return value.map(displayValue).filter(Boolean).join(', ');
  if (typeof value === 'object') {
    return Object.entries(value)
      .map(([key, nestedValue]) => {
        const formatted = displayValue(nestedValue);
        const label = key.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/_/g, ' ');
        return formatted ? `${label}: ${formatted}` : '';
      })
      .filter(Boolean)
      .join(' · ');
  }
  return String(value);
}

function formatCurrency(value) {
  const amount = Number(value);
  return `₹${(Number.isFinite(amount) ? amount : 0).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function dateText(value) {
  if (!value) return '';
  const date = new Date(value);
  return Number.isNaN(date.valueOf())
    ? String(value)
    : date.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
}

function parseDescription(value) {
  const empty = { about: '', productDetails: {}, sizeFit: {} };
  if (!value) return empty;
  let parsed = value;
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!trimmed) return empty;
    if (trimmed.startsWith('{')) {
      try {
        parsed = JSON.parse(trimmed);
      } catch {
        return { ...empty, about: trimmed };
      }
    } else {
      return { ...empty, about: trimmed };
    }
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return empty;
  return {
    about: typeof parsed.about === 'string'
      ? parsed.about.trim()
      : typeof parsed.summary === 'string'
        ? parsed.summary.trim()
        : '',
    productDetails: parsed.product_details && typeof parsed.product_details === 'object'
      ? parsed.product_details
      : {},
    sizeFit: parsed.size_fit && typeof parsed.size_fit === 'object'
      ? parsed.size_fit
      : {},
  };
}

function getStockStatus(product) {
  const status = String(product.stock_status || product.status || '').toLowerCase();
  const stock = Number(product.total_stock ?? product.stock ?? 0);
  if (status.includes('out') || stock <= 0) return 'Out of Stock';
  if (status.includes('low') || stock < 10) return 'Low Stock';
  return 'In Stock';
}

function statusStyle(status) {
  if (status === 'Out of Stock') return 'border-danger/30 bg-danger/10 text-danger';
  if (status === 'Low Stock') return 'border-warning/30 bg-warning/10 text-warning';
  return 'border-success/30 bg-success/10 text-success';
}

function DetailCard({ title, Icon, fields }) {
  const visibleFields = fields.filter(([, value]) => displayValue(value) !== '');
  if (!visibleFields.length) return null;
  return (
    <View className="overflow-hidden rounded-2xl border border-border bg-surface">
      <View className="flex-row items-center gap-3 border-b border-border bg-background px-4 py-3">
        <View className="h-8 w-8 items-center justify-center rounded-xl bg-primary/10">
          <Icon color={colors.primary} size={16} />
        </View>
        <Text className="flex-1 text-sm font-extrabold text-primary-dark">{title}</Text>
      </View>
      <View className="px-4">
        {visibleFields.map(([label, value]) => (
          <View className="flex-row items-start justify-between gap-4 border-b border-border/60 py-3" key={label}>
            <Text className="flex-1 text-xs text-muted">{label}</Text>
            <Text className="flex-1 text-right text-xs font-semibold text-text">
              {displayValue(value)}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}

function ActionButton({ label, Icon, onPress, disabled = false, secondary = false }) {
  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="button"
      className={`min-h-11 flex-1 flex-row items-center justify-center gap-2 rounded-xl px-3 ${
        secondary ? 'border border-border bg-surface' : 'bg-primary'
      } ${disabled ? 'opacity-50' : 'active:opacity-70'}`}
      disabled={disabled}
      onPress={onPress}
    >
      <Icon color={secondary ? colors.primary : colors.surface} size={16} />
      <Text className={`text-xs font-bold ${secondary ? 'text-primary-dark' : 'text-surface'}`}>
        {label}
      </Text>
    </Pressable>
  );
}

export default function ProductsDetails({ product: initialProduct, onNavigate, onEditProduct }) {
  const { width } = useWindowDimensions();
  const productId = getProductId(initialProduct);
  const [product, setProduct] = useState(initialProduct || null);
  const [loading, setLoading] = useState(true);
  const requestId = useRef(0);
  const [errorMessage, setErrorMessage] = useState('');
  const [activeImage, setActiveImage] = useState(0);
  const [activeVariantIndex, setActiveVariantIndex] = useState(0);
  const [activeSize, setActiveSize] = useState('');
  const [activeTab, setActiveTab] = useState('information');
  const [deleting, setDeleting] = useState(false);
  const [mainImageFailed, setMainImageFailed] = useState(false);

  const loadProduct = useCallback(async () => {
    const currentRequestId = ++requestId.current;
    if (!productId) {
      setLoading(false);
      setErrorMessage('This product does not have a valid ID.');
      return;
    }
    setLoading(true);
    setErrorMessage('');
    try {
      const { data } = await api.get(`/products/${productId}`);
      const details = data?.product || data;
      if (!details || typeof details !== 'object' || Array.isArray(details)) {
        throw new Error('The server returned invalid product details.');
      }
      if (currentRequestId !== requestId.current) return;
      const availableVariants = parseArray(details.variants);
      const firstVariant = availableVariants[0];
      const firstSize = firstVariant?.sizesStock && typeof firstVariant.sizesStock === 'object'
        ? Object.keys(firstVariant.sizesStock)[0] || ''
        : '';
      setProduct(details);
      setActiveImage(0);
      setActiveVariantIndex(availableVariants.length ? 0 : -1);
      setActiveSize(firstSize);
      setActiveTab('information');
      setMainImageFailed(false);
    } catch (error) {
      if (currentRequestId !== requestId.current) return;
      setErrorMessage(error?.message || 'Could not load product details.');
      if (!initialProduct) setProduct(null);
    } finally {
      if (currentRequestId === requestId.current) setLoading(false);
    }
  }, [initialProduct, productId]);

  useEffect(() => {
    loadProduct();
    return () => {
      requestId.current += 1;
    };
  }, [loadProduct]);

  const refreshControl = useAdminRefresh(loadProduct);

  const variants = useMemo(() => parseArray(product?.variants), [product?.variants]);
  const variantImages = useMemo(() => variants.map((variant) => {
    const colorName = variant.colorName || variant.color;
    const colorImages = product?.colorImages?.[variant.color] ?? product?.colorImages?.[colorName];
    return [
      ...parseArray(variant.images),
      ...parseArray(colorImages),
    ]
      .map(imagePath)
      .filter(Boolean)
      .filter((image, index, list) => list.indexOf(image) === index);
  }), [product?.colorImages, variants]);
  const images = useMemo(() => [
    ...parseArray(product?.images).map(imagePath),
    ...variantImages.flat(),
  ].filter(Boolean).filter((image, index, list) => list.indexOf(image) === index), [
    product?.images,
    variantImages,
  ]);
  const activeVariantImages = activeVariantIndex >= 0 ? variantImages[activeVariantIndex] : null;
  const galleryImages = activeVariantImages?.length ? activeVariantImages : images;
  const safeImageIndex = galleryImages.length ? activeImage % galleryImages.length : 0;
  const selectedImage = galleryImages[safeImageIndex] || '';
  const activeVariant = activeVariantIndex >= 0 ? variants[activeVariantIndex] : null;
  const activeVariantSizes = activeVariant?.sizesStock && typeof activeVariant.sizesStock === 'object'
    ? Object.entries(activeVariant.sizesStock)
    : [];
  const stockStatus = product ? getStockStatus(product) : 'Unknown';
  const mrp = Number(product?.mrp || 0);
  const offerPrice = Number(
    product?.final_selling_price
      ?? product?.offer_price
      ?? product?.sellingPrice
      ?? product?.mrp
      ?? 0,
  );
  const discount = mrp > offerPrice
    ? (mrp - offerPrice) / mrp * 100
    : Number(product?.discount || 0);
  const {
    about: descriptionAbout,
    productDetails: descriptionDetails,
    sizeFit: sizeFitDetails,
  } = parseDescription(product?.description);
  const fullDescription = typeof product?.full_description === 'string'
    ? product.full_description.trim()
    : displayValue(product?.full_description);
  const summaryDescription = descriptionAbout || fullDescription;

  const refreshProduct = loadProduct;

  const editCurrentProduct = () => {
    if (product && onEditProduct) onEditProduct(product);
    else Alert.alert('Edit unavailable', 'Could not open the product editor.');
  };

  const handleDelete = () => {
    if (!productId || !product) {
      Alert.alert('Delete unavailable', 'This product has no valid ID.');
      return;
    }
    Alert.alert(
      'Delete product?',
      `Are you sure you want to delete "${product.name || 'this product'}"? This action cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: deleting ? 'Deleting…' : 'Delete',
          style: 'destructive',
          onPress: async () => {
            setDeleting(true);
            try {
              await api.delete(`/products/${productId}`);
              Alert.alert('Product deleted', 'The product was removed successfully.');
              onNavigate?.('Products');
            } catch (error) {
              Alert.alert('Could not delete product', error?.message || 'Please try again.');
              setDeleting(false);
            }
          },
        },
      ],
    );
  };

  const openStorePage = async () => {
    const storeUrl = product?.store_url || product?.product_url || product?.productUrl;
    if (!storeUrl) {
      Alert.alert('Store link unavailable', 'This product does not have a public store URL.');
      return;
    }
    try {
      await Linking.openURL(storeUrl);
    } catch (error) {
      Alert.alert('Could not open store link', error?.message || 'Please try again.');
    }
  };

  const shareProduct = async () => {
    const storeUrl = product?.store_url || product?.product_url || product?.productUrl;
    const message = [product?.name || 'Fashion Hub product', storeUrl].filter(Boolean).join('\n');
    try {
      await Share.share({ title: product?.name || 'Product', message });
    } catch (error) {
      Alert.alert('Could not share product', error?.message || 'Please try again.');
    }
  };

  const selectImage = (index, variantIndex = -1) => {
    setActiveVariantIndex(variantIndex);
    setActiveImage(index);
    setMainImageFailed(false);
  };

  const productInfo = product ? [
    ['Product Name', product.name],
    ['Category', product.category],
    ['Subcategory', product.subcategory],
    ['SKU / Code', product.product_code],
    ['Gender', product.gender],
    ['Stock Status', stockStatus],
    ['Created At', dateText(product.created_at)],
    ['Updated At', dateText(product.updated_at)],
  ] : [];
  const pricingInfo = product ? [
    ['MRP', mrp > offerPrice ? formatCurrency(mrp) : ''],
    ['Offer Price', formatCurrency(product.offer_price ?? offerPrice)],
    ['Final Price', formatCurrency(product.final_selling_price ?? offerPrice)],
    ['Discount', discount > 0 ? `${discount.toFixed(0)}%` : ''],
    ['Offer Type', product.discountType || product.offer_type],
    ['Platform Fee', product.platformFee != null ? `${product.platformFee}%` : ''],
    ['Customer Total', product.total != null ? formatCurrency(product.total) : ''],
  ] : [];
  const additionalInfo = product ? [
    ['Brand', product.brand],
    ['Product Type', product.product_type],
    ['Material', product.material],
    ['Fabric', descriptionDetails.Fabric],
    ['Primary Color', descriptionDetails.Color],
    ['Neckline', descriptionDetails.Neckline || product.neck_type],
    ['Fit Type', sizeFitDetails.FitType || product.fit_type],
    ['Care Instructions', product.care_instructions],
    ['Wash Care', product.wash_care || product.washInstructions],
    ['Exchange Policy', product.exchangePolicy],
    ['Warranty', product.warranty],
    ['Featured Product', product.featured],
    ['Best Seller', product.best_seller],
  ] : [];
  const specifications = product ? [
    ['Product Size', product.product_size],
    ['Available Sizes', parseArray(product.available_sizes).length
      ? parseArray(product.available_sizes)
      : parseArray(product.selectedSizes)],
    ['Length', product.length || product.top_length],
    ['Sleeve Type', product.sleeve_type],
    ['Neck Type', product.neck_type || descriptionDetails.Neckline],
    ['Fit Type', product.fit_type || sizeFitDetails.FitType],
    ['Model Height', sizeFitDetails.ModelHeight],
    ['Model Wears', sizeFitDetails.ModelWears],
    ['Size On Model', sizeFitDetails.SizeOnModel],
    ['Specifications', product.specifications],
  ] : [];

  return (
    <View className="w-full flex-1">
      <ImagePageHeader
        title={product?.name || 'Product Details'}
        subtitle="View product information and stock."
        backLabel="Back to products"
        onBack={() => onNavigate?.('Products')}
      >
        <Pressable
          accessibilityLabel="Refresh product details"
          accessibilityRole="button"
          className="h-10 w-10 shrink-0 items-center justify-center rounded-full border border-secondary/70 bg-primary-dark/40 active:opacity-75 disabled:opacity-50"
          disabled={loading}
          onPress={refreshProduct}
        >
          <RefreshIcon color={colors['secondary-light']} size={18} />
        </Pressable>
      </ImagePageHeader>

      <ScrollView
        className="flex-1"
        contentContainerClassName="pb-28"
        refreshControl={refreshControl}
        showsVerticalScrollIndicator={false}
      >
        <View className="w-full max-w-[1080px] gap-4 self-center px-4">
      {loading && !product ? (
        <SkeletonList variant="compact" count={4} />
      ) : !product ? (
        <View className="items-center rounded-2xl border border-border bg-surface px-6 py-10">
          <View className="h-14 w-14 items-center justify-center rounded-2xl bg-primary/10">
            <PackageIcon color={colors.primary} size={25} />
          </View>
          <Text className="mt-4 text-lg font-extrabold text-primary-dark">
            Product details unavailable
          </Text>
          <Text accessibilityRole="alert" className="mt-2 text-center text-sm text-muted">
            {errorMessage || 'This product may have been removed.'}
          </Text>
          <View className="mt-5 flex-row gap-2">
            <ActionButton label="Retry" Icon={RefreshIcon} onPress={refreshProduct} secondary />
            <ActionButton label="Back to products" Icon={ChevronLeftIcon} onPress={() => onNavigate?.('Products')} />
          </View>
        </View>
      ) : (
        <>
          {!!errorMessage && (
            <Pressable
              accessibilityRole="button"
              className="flex-row items-center justify-between rounded-xl border border-warning/30 bg-warning/10 px-4 py-3"
              onPress={refreshProduct}
            >
              <Text className="mr-3 flex-1 text-xs font-semibold text-warning">{errorMessage}</Text>
              <Text className="text-xs font-extrabold text-warning">Retry</Text>
            </Pressable>
          )}

          <View className={width >= 760 ? 'flex-row items-stretch gap-4' : 'gap-4'}>
            <View className={width >= 760 ? 'w-[42%]' : 'w-full'}>
              <View className="overflow-hidden rounded-2xl border border-border bg-surface p-3">
                <View className="aspect-square items-center justify-center overflow-hidden rounded-xl border border-border bg-background">
                  {selectedImage && !mainImageFailed ? (
                    <Image
                      accessibilityLabel={product.name || 'Product photo'}
                      className="h-full w-full"
                      onError={() => setMainImageFailed(true)}
                      resizeMode="cover"
                      source={{ uri: assetUrl(selectedImage) }}
                    />
                  ) : (
                    <View className="items-center px-6">
                      <PackageIcon color={colors.primary} size={36} />
                      <Text className="mt-3 text-center text-sm font-semibold text-muted">
                        No product image available
                      </Text>
                    </View>
                  )}
                  {galleryImages.length > 1 && (
                    <>
                      <Pressable
                        accessibilityLabel="Previous product image"
                        className="absolute left-3 h-10 w-10 items-center justify-center rounded-full border border-border bg-surface/95"
                        onPress={() => {
                          setMainImageFailed(false);
                          setActiveImage((safeImageIndex + galleryImages.length - 1) % galleryImages.length);
                        }}
                      >
                        <ChevronLeftIcon color={colors.primary} size={20} />
                      </Pressable>
                      <Pressable
                        accessibilityLabel="Next product image"
                        className="absolute right-3 h-10 w-10 items-center justify-center rounded-full border border-border bg-surface/95"
                        onPress={() => {
                          setMainImageFailed(false);
                          setActiveImage((safeImageIndex + 1) % galleryImages.length);
                        }}
                      >
                        <ChevronRightIcon color={colors.primary} size={20} />
                      </Pressable>
                      <Text className="absolute bottom-3 right-3 rounded-full bg-text/75 px-3 py-1 text-[10px] font-bold text-surface">
                        {safeImageIndex + 1} / {galleryImages.length}
                      </Text>
                    </>
                  )}
                </View>
                {!!galleryImages.length && (
                  <ScrollView
                    className="mt-3"
                    contentContainerClassName="flex-row gap-2 pb-1"
                    horizontal
                    showsHorizontalScrollIndicator={false}
                  >
                    {galleryImages.slice(0, 10).map((image, index) => (
                      <Pressable
                        accessibilityLabel={`Show product image ${index + 1}`}
                        accessibilityState={{ selected: safeImageIndex === index }}
                        className={`h-14 w-14 overflow-hidden rounded-lg border-2 p-0.5 ${
                          safeImageIndex === index ? 'border-primary' : 'border-border'
                        }`}
                        key={`${image}-${index}`}
                        onPress={() => selectImage(index, activeVariantIndex)}
                      >
                        <Image
                          className="h-full w-full rounded-md"
                          resizeMode="cover"
                          source={{ uri: assetUrl(image) }}
                        />
                      </Pressable>
                    ))}
                  </ScrollView>
                )}
              </View>
            </View>

            <View className="flex-1 gap-4">
              <View className="rounded-2xl border border-border bg-surface p-5">
                <View className="flex-row flex-wrap items-center justify-between gap-2">
                  <View className="flex-row flex-wrap gap-2">
                    {!!product.product_code && (
                      <Text className="rounded-lg border border-border bg-background px-2.5 py-1 text-[10px] font-extrabold text-primary-dark">
                        SKU: {product.product_code}
                      </Text>
                    )}
                    {!!product.category && (
                      <Text className="rounded-lg border border-border bg-background px-2.5 py-1 text-[10px] font-bold text-muted">
                        {[product.category, product.subcategory].filter(Boolean).join(' · ')}
                      </Text>
                    )}
                  </View>
                  <View className="flex-row items-center gap-2">
                    <Text className={`rounded-full border px-3 py-1 text-[10px] font-extrabold ${statusStyle(stockStatus)}`}>
                      {stockStatus}
                    </Text>
                    <Pressable
                      accessibilityLabel="Refresh product details"
                      accessibilityRole="button"
                      className="h-9 w-9 items-center justify-center rounded-lg bg-primary/10"
                      disabled={loading}
                      onPress={refreshProduct}
                    >
                      <RefreshIcon color={colors.primary} size={16} />
                    </Pressable>
                  </View>
                </View>

                <Text className="mt-4 text-2xl font-extrabold text-primary-dark">
                  {product.name || 'Unnamed product'}
                </Text>
                <View className="mt-3 flex-row flex-wrap items-center gap-4">
                  {product.rating != null && (
                    <View className="flex-row items-center gap-1">
                      <StarIcon color={colors.secondary} fill={colors.secondary} size={15} />
                      <Text className="text-xs font-bold text-text">{Number(product.rating).toFixed(1)}</Text>
                      {product.total_reviews != null && (
                        <Text className="text-xs text-muted">({product.total_reviews} reviews)</Text>
                      )}
                    </View>
                  )}
                  {product.total_stock != null && (
                    <View className="flex-row items-center gap-1.5">
                      <PackageIcon color={colors.primary} size={15} />
                      <Text className="text-xs font-semibold text-muted">
                        {Number(product.total_stock).toLocaleString('en-IN')} units in stock
                      </Text>
                    </View>
                  )}
                </View>
                {!!summaryDescription && (
                  <Text className="mt-4 text-sm leading-6 text-muted">{summaryDescription}</Text>
                )}

                <View className="mt-5 rounded-xl border border-border bg-background p-4">
                  <Text className="text-[10px] font-extrabold uppercase tracking-widest text-muted">
                    Selling price
                  </Text>
                  <View className="mt-1 flex-row flex-wrap items-baseline gap-2">
                    <Text className="text-3xl font-black text-primary-dark">
                      {formatCurrency(product.final_selling_price ?? offerPrice)}
                    </Text>
                    {mrp > offerPrice && (
                      <Text className="text-sm font-semibold text-muted line-through">
                        {formatCurrency(mrp)}
                      </Text>
                    )}
                    {discount > 0 && (
                      <Text className="rounded-full border border-success/30 bg-success/10 px-2 py-1 text-[10px] font-extrabold text-success">
                        {discount.toFixed(0)}% OFF
                      </Text>
                    )}
                  </View>
                </View>

                {!!variants.length && (
                  <View className="mt-5">
                    <View className="mb-2 flex-row items-center justify-between">
                      <Text className="text-xs font-extrabold uppercase tracking-wider text-muted">
                        Color variants
                      </Text>
                      {activeVariantIndex >= 0 && (
                        <Pressable
                          accessibilityRole="button"
                          onPress={() => {
                            setActiveVariantIndex(-1);
                            setActiveSize('');
                            setActiveImage(0);
                            setMainImageFailed(false);
                          }}
                        >
                          <Text className="text-[10px] font-bold text-primary">Show all images</Text>
                        </Pressable>
                      )}
                    </View>
                    <View className="flex-row flex-wrap gap-2">
                      {variants.map((variant, index) => {
                        const colorName = variant.colorName || variant.color || `Color ${index + 1}`;
                        const colorImage = variantImages[index]?.[0];
                        const selected = activeVariantIndex === index;
                        return (
                          <Pressable
                            accessibilityLabel={`Show ${colorName} images`}
                            accessibilityState={{ selected }}
                            className={`flex-row items-center gap-2 rounded-xl border p-1.5 pr-3 ${
                              selected ? 'border-primary bg-primary/5' : 'border-border bg-surface'
                            }`}
                            key={`${colorName}-${index}`}
                            onPress={() => {
                              setActiveVariantIndex(index);
                              setActiveSize(
                                variant.sizesStock && typeof variant.sizesStock === 'object'
                                  ? Object.keys(variant.sizesStock)[0] || ''
                                  : '',
                              );
                              setActiveImage(0);
                              setMainImageFailed(false);
                            }}
                          >
                            {colorImage ? (
                              <Image
                                className="h-8 w-8 rounded-lg"
                                resizeMode="cover"
                                source={{ uri: assetUrl(colorImage) }}
                              />
                            ) : (
                              <View
                                className="h-8 w-8 rounded-lg border border-border"
                                style={{ backgroundColor: variant.color || colors.background }}
                              />
                            )}
                            <Text className="text-[10px] font-bold text-text">{colorName}</Text>
                          </Pressable>
                        );
                      })}
                    </View>
                    {!!activeVariantSizes.length && (
                      <View className="mt-3 flex-row flex-wrap gap-1.5">
                        {activeVariantSizes.map(([size, quantity]) => {
                          const count = Number(quantity) || 0;
                          const stockClass = count <= 0
                            ? 'border-danger/30 bg-danger/10'
                            : count < 5
                              ? 'border-warning/30 bg-warning/10'
                              : 'border-success/30 bg-success/10';
                          const stockTextClass = count <= 0
                            ? 'text-danger'
                            : count < 5
                              ? 'text-warning'
                              : 'text-success';
                          const selected = String(size) === activeSize;
                          return (
                            <Pressable
                              accessibilityRole="button"
                              accessibilityLabel={`${size} size, ${count} in stock`}
                              accessibilityState={{ selected }}
                              className={`rounded-lg border px-2.5 py-1 ${
                                selected ? 'border-primary bg-primary' : stockClass
                              }`}
                              key={size}
                              onPress={() => setActiveSize(String(size))}
                            >
                              <Text className={`text-[10px] font-bold ${selected ? 'text-surface' : stockTextClass}`}>
                                {size}: {count}
                              </Text>
                            </Pressable>
                          );
                        })}
                      </View>
                    )}
                  </View>
                )}

                <View className="mt-5 flex-row flex-wrap gap-2">
                  <ActionButton label="Edit product" Icon={EditIcon} onPress={editCurrentProduct} />
                  <ActionButton label="Share" Icon={ShareIcon} onPress={shareProduct} secondary />
                  <ActionButton label="Store page" Icon={ExternalLinkIcon} onPress={openStorePage} secondary />
                </View>
                <Pressable
                  accessibilityLabel="Delete product"
                  accessibilityRole="button"
                  className="mt-3 min-h-10 flex-row items-center justify-center gap-2 rounded-xl border border-danger/30 bg-danger/5 px-4"
                  disabled={deleting}
                  onPress={handleDelete}
                >
                  {deleting ? (
                    <ActivityIndicator color={colors.danger} size="small" />
                  ) : (
                    <TrashIcon color={colors.danger} size={15} />
                  )}
                  <Text className="text-xs font-bold text-danger">
                    {deleting ? 'Deleting…' : 'Delete product'}
                  </Text>
                </Pressable>
              </View>
            </View>
          </View>

          <ScrollView
            contentContainerClassName="flex-row gap-1"
            horizontal
            showsHorizontalScrollIndicator={false}
            className="rounded-2xl border border-border bg-surface p-1.5"
          >
            {TABS.map(({ id, label, Icon }) => {
              const selected = activeTab === id;
              return (
                <Pressable
                  accessibilityLabel={`${label} tab`}
                  accessibilityRole="tab"
                  accessibilityState={{ selected }}
                  className={`min-h-10 flex-row items-center gap-2 rounded-xl px-3 py-2 ${
                    selected ? 'bg-primary' : 'active:bg-background'
                  }`}
                  key={id}
                  onPress={() => setActiveTab(id)}
                >
                  <Icon color={selected ? colors.surface : colors.muted} size={15} />
                  <Text className={`text-[10px] font-bold ${selected ? 'text-surface' : 'text-muted'}`}>
                    {label}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          {activeTab === 'information' && (
            <View className={width >= 760 ? 'flex-row flex-wrap gap-3' : 'gap-3'}>
              <View className={width >= 760 ? 'w-[49%]' : 'w-full'}>
                <DetailCard title="Basic Information" Icon={PackageIcon} fields={productInfo} />
              </View>
              <View className={width >= 760 ? 'w-[49%]' : 'w-full'}>
                <DetailCard title="Pricing Information" Icon={DollarSignIcon} fields={pricingInfo} />
              </View>
              <View className="w-full">
                <DetailCard title="Additional Details" Icon={BookmarkIcon} fields={additionalInfo} />
              </View>
            </View>
          )}

          {activeTab === 'pricing' && (
            <View className={width >= 760 ? 'flex-row gap-3' : 'gap-3'}>
              <View className="flex-1">
                <DetailCard title="Pricing Information" Icon={DollarSignIcon} fields={pricingInfo} />
              </View>
              <View className="flex-1">
                <DetailCard
                  title="Stock & Publishing"
                  Icon={PackageIcon}
                  fields={[
                    ['Stock Quantity', product.total_stock != null ? `${product.total_stock} units` : product.stock],
                    ['Stock Status', stockStatus],
                    ['Warehouse / Location', product.warehouse],
                    ['Product Status', product.status],
                    ['Featured Product', product.featured],
                    ['New Arrival', product.new_arrival],
                    ['Best Seller', product.best_seller],
                    ['Visible', product.isVisiable ?? product.isVisible],
                  ]}
                />
              </View>
            </View>
          )}

          {activeTab === 'images' && (
            <View className="rounded-2xl border border-border bg-surface p-4">
              <Text className="mb-4 text-base font-extrabold text-primary-dark">
                Product Images ({images.length})
              </Text>
              {images.length ? (
                <View className="flex-row flex-wrap gap-2">
                  {images.map((image, index) => (
                    <Pressable
                      accessibilityLabel={`Open product image ${index + 1}`}
                      className="h-24 w-[31%] overflow-hidden rounded-xl border border-border bg-background"
                      key={`${image}-${index}`}
                      onPress={() => selectImage(index)}
                    >
                      <Image
                        className="h-full w-full"
                        resizeMode="cover"
                        source={{ uri: assetUrl(image) }}
                      />
                    </Pressable>
                  ))}
                </View>
              ) : (
                <Text className="text-sm text-muted">No product images have been added.</Text>
              )}
              {!!product.video && (
                <Pressable
                  className="mt-4 flex-row items-center gap-2"
                  onPress={() => Linking.openURL(assetUrl(product.video)).catch((error) => {
                    Alert.alert('Could not open product video', error?.message || 'Please try again.');
                  })}
                >
                  <ExternalLinkIcon color={colors.primary} size={16} />
                  <Text className="text-xs font-bold text-primary">Open product video</Text>
                </Pressable>
              )}
              {(product.certificate || product.size_guide_chart || product.sizeImg) && (
                <View className="mt-4 flex-row flex-wrap gap-2">
                  {[
                    ['Size guide', product.size_guide_chart || product.sizeImg],
                    ['Certificate', product.certificate],
                  ].filter(([, uri]) => uri).map(([label, uri]) => (
                    <Pressable
                      accessibilityRole="button"
                      className="flex-row items-center gap-2 rounded-xl border border-border bg-background px-3 py-2"
                      key={label}
                      onPress={() => Linking.openURL(assetUrl(uri)).catch((error) => {
                        Alert.alert('Could not open document', error?.message || 'Please try again.');
                      })}
                    >
                      <ExternalLinkIcon color={colors.primary} size={14} />
                      <Text className="text-xs font-bold text-primary-dark">{label}</Text>
                    </Pressable>
                  ))}
                </View>
              )}
            </View>
          )}

          {activeTab === 'variants' && (
            <View className="rounded-2xl border border-border bg-surface p-4">
              <Text className="mb-4 text-base font-extrabold text-primary-dark">
                Variants & Size Stock ({variants.length})
              </Text>
              {variants.length ? (
                <View className="gap-3">
                  {variants.map((variant, index) => {
                    const sizes = variant.sizesStock && typeof variant.sizesStock === 'object'
                      ? Object.entries(variant.sizesStock)
                      : [];
                    const variantImageCount = variantImages[index]?.length || parseArray(variant.images).length;
                    return (
                      <View
                        className="rounded-xl border border-border bg-background p-4"
                        key={`${variant.colorName || variant.color || 'variant'}-${index}`}
                      >
                        <View className="flex-row flex-wrap items-center justify-between gap-2">
                          <Text className="text-sm font-extrabold text-primary-dark">
                            {variant.colorName || variant.color || `Variant ${index + 1}`}
                          </Text>
                          {!!variantImageCount && (
                            <Text className="rounded-full border border-border bg-surface px-2.5 py-1 text-[10px] font-bold text-muted">
                              {variantImageCount} {variantImageCount === 1 ? 'image' : 'images'}
                            </Text>
                          )}
                        </View>
                        {sizes.length ? (
                          <View className="mt-3 flex-row flex-wrap gap-1.5">
                            {sizes.map(([size, quantity]) => {
                              const count = Number(quantity) || 0;
                              const style = count <= 0
                                ? 'border-danger/30 bg-danger/10 text-danger'
                                : count < 5
                                  ? 'border-warning/30 bg-warning/10 text-warning'
                                  : 'border-success/30 bg-success/10 text-success';
                              return (
                                <Text className={`rounded-lg border px-2.5 py-1 text-[10px] font-bold ${style}`} key={size}>
                                  {size}: {count}
                                </Text>
                              );
                            })}
                          </View>
                        ) : (
                          <Text className="mt-2 text-xs text-muted">
                            Sizes: {displayValue(variant.sizes) || 'Not specified'}
                          </Text>
                        )}
                      </View>
                    );
                  })}
                </View>
              ) : (
                <Text className="text-sm text-muted">No product variants have been added.</Text>
              )}
            </View>
          )}

          {activeTab === 'specifications' && (
            <View className={width >= 760 ? 'flex-row gap-3' : 'gap-3'}>
              <View className="flex-1">
                <DetailCard title="Specifications" Icon={GridIcon} fields={specifications} />
              </View>
              <View className="flex-1">
                <DetailCard
                  title="Product Specifications"
                  Icon={InfoIcon}
                  fields={ [['Details', product.specifications || 'No specifications have been added.']] }
                />
              </View>
            </View>
          )}

          {activeTab === 'additional' && (
            <View className={width >= 760 ? 'flex-row flex-wrap gap-3' : 'gap-3'}>
              <View className={width >= 760 ? 'w-[49%]' : 'w-full'}>
                <DetailCard
                  title="Product Description"
                  Icon={InfoIcon}
                  fields={[
                    ['Description', descriptionAbout],
                    ['Full Description', fullDescription !== descriptionAbout ? fullDescription : ''],
                    ['Highlights', parseArray(product.highlights)],
                  ]}
                />
              </View>
              <View className={width >= 760 ? 'w-[49%]' : 'w-full'}>
                <DetailCard title="Fabric & Dress Details" Icon={BookmarkIcon} fields={[
                  ['Fabric', descriptionDetails.Fabric],
                  ['Primary Color', descriptionDetails.Color],
                  ['Neckline', descriptionDetails.Neckline || product.neck_type],
                  ['Bottom / Cut Type', descriptionDetails.BottomType],
                  ['Material Composition', descriptionDetails.material || product.material],
                ]} />
              </View>
              <View className={width >= 760 ? 'w-[49%]' : 'w-full'}>
                <DetailCard title="Size & Fit Reference" Icon={GridIcon} fields={[
                  ['Fit Type', sizeFitDetails.FitType || product.fit_type],
                  ['Model Height', sizeFitDetails.ModelHeight],
                  ['Model Wears', sizeFitDetails.ModelWears],
                  ['Size On Model', sizeFitDetails.SizeOnModel],
                ]} />
              </View>
              <View className={width >= 760 ? 'w-[49%]' : 'w-full'}>
                <DetailCard title="Additional Details" Icon={BookmarkIcon} fields={additionalInfo} />
              </View>
            </View>
          )}

          {activeTab === 'reviews' && (
            <DetailCard
              title="Customer Reviews"
              Icon={StarIcon}
              fields={[
                ['Average Rating', product.rating != null ? `${Number(product.rating).toFixed(1)} / 5` : 'No ratings yet'],
                ['Total Reviews', product.total_reviews ?? 0],
              ]}
            />
          )}

          {activeTab === 'activity' && (
            <DetailCard
              title="Activity Log"
              Icon={ActivityIcon}
              fields={[
                ['Product Created', dateText(product.created_at)],
                ['Last Updated', dateText(product.updated_at)],
                ['Current Status', product.status],
                ['Product ID', product.id ?? product._id ?? product.product_id],
              ]}
            />
          )}
        </>
      )}
        </View>
      </ScrollView>
    </View>
  );
}