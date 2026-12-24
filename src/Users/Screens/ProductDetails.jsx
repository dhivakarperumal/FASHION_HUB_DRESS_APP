import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import HeartIcon from 'lucide-react-native/icons/heart';
import ShoppingCartIcon from 'lucide-react-native/icons/shopping-cart';
import ZapIcon from 'lucide-react-native/icons/zap';
import Alert from '../../Components/CustomAlert';
import api from '../../api';
import ProductCard from '../Components/ProductCard';
import ProductOptionsSelector from '../Components/ProductOptionsSelector';
import { SkeletonBlock } from '../Components/Skeleton';
import {
  CACHE_KEYS,
  getCachedData,
  hasCachedData,
  productDetailCacheKey,
  productReviewsCacheKey,
  setCachedData,
} from '../utils/screenCache';
import {
  formatPrice,
  getProductDescription,
  getProductId,
  getProductImageUri,
  getProductImageUris,
  getProductPrice,
  getProductSizes,
  getProductVariants,
  getVariantAvailableStock,
  parseProductOptions,
} from '../utils/catalog';

function printable(value) {
  if (value === null || value === undefined || value === '') return '';
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (Array.isArray(value)) return value.map(printable).filter(Boolean).join(', ');
  if (typeof value === 'object') {
    return Object.entries(value)
      .map(([key, item]) => `${key}: ${printable(item)}`)
      .filter(Boolean)
      .join(' · ');
  }
  return String(value);
}

function DetailCard({ title, fields }) {
  const visibleFields = fields.filter(([, value]) => printable(value));
  if (!visibleFields.length) return null;

  return (
    <View className="mt-4 rounded-2xl border border-secondary/30 bg-surface p-4">
      <Text className="text-base font-extrabold text-primary-dark">{title}</Text>
      {visibleFields.map(([label, value]) => (
        <View
          key={label}
          className="mt-3 flex-row justify-between gap-4 border-b border-border/70 pb-2 last:border-0"
        >
          <Text className="flex-1 text-xs text-muted">{label}</Text>
          <Text className="flex-1 text-right text-xs font-semibold text-text">
            {printable(value)}
          </Text>
        </View>
      ))}
    </View>
  );
}

export default function ProductDetails({
  initialProduct,
  onBack,
  onAddToCart,
  onBuyNow,
  onToggleWishlist,
  onOpenProduct,
  onRequireLogin,
  user,
  isWishlisted = false,
  isWishlistPending = false,
  isAddingToCart = false,
  wishlistIds = new Set(),
  pendingWishlistIds = new Set(),
  addingCartIds = new Set(),
}) {
  const { width: windowWidth } = useWindowDimensions();
  const productId = getProductId(initialProduct);
  const detailKey = productDetailCacheKey(productId);
  const reviewsKey = productReviewsCacheKey(productId);
  const [product, setProduct] = useState(
    () => getCachedData(detailKey) || initialProduct,
  );
  const [loading, setLoading] = useState(
    () => productId !== null && productId !== undefined && !hasCachedData(detailKey),
  );
  const [productError, setProductError] = useState('');
  const [retryKey, setRetryKey] = useState(0);
  const [reviews, setReviews] = useState(() => getCachedData(reviewsKey) || []);
  const [reviewsLoading, setReviewsLoading] = useState(
    () => productId !== null && productId !== undefined && !hasCachedData(reviewsKey),
  );
  const [reviewsError, setReviewsError] = useState('');
  const [reviewsRetryKey, setReviewsRetryKey] = useState(0);
  const [relatedProducts, setRelatedProducts] = useState(
    () => getCachedData(CACHE_KEYS.PRODUCTS) || [],
  );
  const [relatedLoading, setRelatedLoading] = useState(
    () => !hasCachedData(CACHE_KEYS.PRODUCTS),
  );
  const [relatedError, setRelatedError] = useState('');
  const [relatedRetryKey, setRelatedRetryKey] = useState(0);
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [reviewName, setReviewName] = useState(
    user?.username || user?.name || '',
  );
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);
  const [hasSubmittedReview, setHasSubmittedReview] = useState(false);
  const [reviewEligibilityLoading, setReviewEligibilityLoading] = useState(
    () => Boolean(user),
  );
  const [reviewEligibilityError, setReviewEligibilityError] = useState('');
  const [reviewSubmitError, setReviewSubmitError] = useState('');
  const [variantIndex, setVariantIndex] = useState(0);
  const [selectedSize, setSelectedSize] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [imageIndex, setImageIndex] = useState(0);
  const [imageFailed, setImageFailed] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [submittingAction, setSubmittingAction] = useState('');
  const [localWishlistPending, setLocalWishlistPending] = useState(false);
  const refreshRequests = useRef({ token: 0, pending: new Set() });
  const cartBusy = Boolean(submittingAction) || isAddingToCart;
  const wishlistBusy = isWishlistPending || localWishlistPending;

  const finishRefresh = useCallback((token, section) => {
    const request = refreshRequests.current;
    if (request.token !== token || !request.pending.has(section)) return;
    request.pending.delete(section);
    if (request.pending.size === 0) setRefreshing(false);
  }, []);

  const refreshProduct = () => {
    if (productId === null || productId === undefined) return;
    const token = refreshRequests.current.token + 1;
    refreshRequests.current = {
      token,
      pending: new Set(['product', 'reviews', 'related']),
    };
    setRefreshing(true);
    setRetryKey(current => current + 1);
    setReviewsRetryKey(current => current + 1);
  };

  useEffect(() => {
    let active = true;
    const refreshToken = refreshRequests.current.token;
    setProductError('');

    if (productId === null || productId === undefined) {
      setProduct(initialProduct);
      setLoading(false);
      if (refreshToken) finishRefresh(refreshToken, 'product');
      return () => {
        active = false;
      };
    }

    if (!retryKey && hasCachedData(detailKey)) {
      setProduct(getCachedData(detailKey));
      setLoading(false);
      if (refreshToken) finishRefresh(refreshToken, 'product');
      return () => {
        active = false;
      };
    }

    setProduct(initialProduct);
    setLoading(true);

    api
      .get(`/products/public/${encodeURIComponent(productId)}`)
      .then(({ data }) => {
        if (!data || typeof data !== 'object' || Array.isArray(data)) {
          throw new TypeError('Product details response is invalid.');
        }
        setCachedData(detailKey, data);
        if (active) setProduct(data);
      })
      .catch(error => {
        if (!active) return;
        console.error('[Users] Could not load product details:', error);
        setProductError(
          error?.response?.data?.message || 'Could not load full product details.',
        );
      })
      .finally(() => {
        if (active) {
          setLoading(false);
          if (refreshToken) finishRefresh(refreshToken, 'product');
        }
      });

    return () => {
      active = false;
    };
  }, [detailKey, finishRefresh, initialProduct, productId, retryKey]);

  useEffect(() => {
    let active = true;
    const refreshToken = refreshRequests.current.token;
    setReviewsError('');

    if (productId === null || productId === undefined) {
      setReviews([]);
      setReviewsLoading(false);
      if (refreshToken) finishRefresh(refreshToken, 'reviews');
      return () => {
        active = false;
      };
    }

    if (!reviewsRetryKey && hasCachedData(reviewsKey)) {
      setReviews(getCachedData(reviewsKey));
      setReviewsLoading(false);
      if (refreshToken) finishRefresh(refreshToken, 'reviews');
      return () => {
        active = false;
      };
    }

    setReviews([]);
    setReviewsLoading(true);

    api
      .get('/reviews', { params: { product_id: productId } })
      .then(({ data }) => {
        if (!Array.isArray(data)) {
          throw new TypeError('Product reviews response must be a list.');
        }
        const published = data.filter(review => review.status === 'Published');
        setCachedData(reviewsKey, published);
        if (active) {
          setReviews(published);
        }
      })
      .catch(error => {
        if (!active) return;
        console.error('[Users] Could not load product reviews:', error);
        setReviewsError(
          error?.response?.data?.message || 'Could not load customer reviews.',
        );
      })
      .finally(() => {
        if (active) {
          setReviewsLoading(false);
          if (refreshToken) finishRefresh(refreshToken, 'reviews');
        }
      });

    return () => {
      active = false;
    };
  }, [finishRefresh, productId, reviewsKey, reviewsRetryKey]);

  useEffect(() => {
    let active = true;
    const refreshToken = refreshRequests.current.token;
    setRelatedError('');

    if (!relatedRetryKey && hasCachedData(CACHE_KEYS.PRODUCTS)) {
      setRelatedProducts(getCachedData(CACHE_KEYS.PRODUCTS));
      setRelatedLoading(false);
      if (refreshToken) finishRefresh(refreshToken, 'related');
      return () => {
        active = false;
      };
    }

    setRelatedLoading(true);
    api
      .get('/products/public')
      .then(({ data }) => {
        if (!Array.isArray(data?.products)) {
          throw new TypeError('The products response must contain a products array.');
        }
        setCachedData(CACHE_KEYS.PRODUCTS, data.products);
        if (active) setRelatedProducts(data.products);
      })
      .catch(error => {
        if (!active) return;
        console.error('[Users] Could not load related products:', error);
        setRelatedError(
          error?.response?.data?.message ||
            error?.message ||
            'Related styles are unavailable right now.',
        );
      })
      .finally(() => {
        if (active) {
          setRelatedLoading(false);
          if (refreshToken) finishRefresh(refreshToken, 'related');
        }
      });

    return () => {
      active = false;
    };
  }, [finishRefresh, relatedRetryKey]);

  useEffect(() => {
    setReviewName(user?.username || user?.name || '');
  }, [user]);

  useEffect(() => {
    let active = true;
    setReviewEligibilityError('');

    if (!user) {
      setHasSubmittedReview(false);
      setReviewEligibilityLoading(false);
      return () => {
        active = false;
      };
    }

    setReviewEligibilityLoading(true);
    api
      .get('/reviews/eligibility', { params: { product_id: productId } })
      .then(({ data }) => {
        if (active) setHasSubmittedReview(Boolean(data?.has_review));
      })
      .catch(error => {
        if (!active) return;
        console.error('[Users] Could not check review eligibility:', error);
        setReviewEligibilityError(
            error?.response?.data?.message ||
              error?.data?.message ||
            error?.message ||
            'Could not check review eligibility.',
        );
      })
      .finally(() => {
        if (active) setReviewEligibilityLoading(false);
      });

    return () => {
      active = false;
    };
  }, [productId, user]);

  const variants = useMemo(() => getProductVariants(product), [product]);
  const variant = variants[variantIndex] || variants[0];
  const sizes = getProductSizes(variant, product);
  const images = getProductImageUris(product, variant);
  const image = images[imageIndex] || images[0] || getProductImageUri(product);
  const size = selectedSize || sizes[0] || 'Free Size';
  const stock = getVariantAvailableStock(product, variant, size);
  const safeQuantity = Math.min(quantity, stock ?? 99);
  const description = getProductDescription(product);
  const descriptionData =
    product?.description && typeof product.description === 'object'
      ? product.description
      : {};
  const productDetails = descriptionData.product_details || {};
  const sizeFitDetails = descriptionData.size_fit || {};
  const price = getProductPrice(product);
  const mrp = Number(product?.mrp) || 0;
  const discount =
    mrp > price && mrp > 0 ? Math.round(((mrp - price) / mrp) * 100) : 0;
  const rating = Number(product?.rating ?? product?.ratings) || 0;
  const relatedCategory = String(product?.category || '').trim().toLowerCase();
  const filteredRelatedProducts = useMemo(() => {
    if (!relatedCategory) return [];
    return relatedProducts
      .filter(item => {
        const itemId = getProductId(item);
        const itemCategory = String(item?.category || '').trim().toLowerCase();
        return (
          itemCategory === relatedCategory &&
          String(itemId) !== String(productId)
        );
      })
      .slice(0, 5);
  }, [productId, relatedCategory, relatedProducts]);
  const relatedCardStyle = useMemo(() => {
    const pageHorizontalPadding = windowWidth * 0.04;
    const sectionContentWidth = windowWidth - pageHorizontalPadding * 2 - 32;
    return {
      width: Math.floor((sectionContentWidth - 12) / 2),
      flexShrink: 0,
    };
  }, [windowWidth]);
  const reviewCardWidth = useMemo(() => {
    const pageHorizontalPadding = windowWidth * 0.04;
    return Math.floor(windowWidth - pageHorizontalPadding * 2 - 32);
  }, [windowWidth]);

  const changeVariant = index => {
    setVariantIndex(index);
    setSelectedSize('');
    setQuantity(1);
    setImageIndex(0);
    setImageFailed(false);
  };

  const handleAction = async action => {
    if (stock === 0 || cartBusy) return;
    const handler = action === 'buy' ? onBuyNow : onAddToCart;
    if (!handler) return;
    setSubmittingAction(action);
    try {
      await handler(product, variant, size, safeQuantity);
    } finally {
      setSubmittingAction('');
    }
  };

  const handleToggleWishlist = async () => {
    if (!onToggleWishlist || wishlistBusy) return;
    setLocalWishlistPending(true);
    try {
      await onToggleWishlist(product);
    } finally {
      setLocalWishlistPending(false);
    }
  };

  const openReviewForm = () => {
    if (!user) {
      onRequireLogin?.();
      return;
    }
    setReviewSubmitError('');
    setShowReviewForm(true);
  };

  const submitReview = async () => {
    if (!reviewName.trim() || !reviewComment.trim()) {
      setReviewSubmitError('Please add your name and review.');
      return;
    }

    setSubmittingReview(true);
    setReviewSubmitError('');
    try {
      const response = await api.post('/reviews', {
        user_name: reviewName.trim(),
        product_id: Number(productId) || productId,
        product_name: product?.name || 'Fashion item',
        rating: reviewRating,
        comment: reviewComment.trim(),
        status: 'Pending',
      });
      const submittedReview = response.data;
      if (submittedReview?.status === 'Published') {
        const published = [submittedReview, ...reviews];
        setReviews(published);
        setCachedData(reviewsKey, published);
      }
      setHasSubmittedReview(true);
      setReviewComment('');
      setShowReviewForm(false);
      Alert.alert(
        'Review submitted',
        submittedReview?.status === 'Published'
          ? 'Thank you for sharing your review.'
          : 'Your review has been submitted and is awaiting approval.',
      );
    } catch (error) {
      console.error('[Users] Could not submit product review:', error);
      setReviewSubmitError(
        error?.response?.data?.message ||
          error?.data?.message ||
          error?.message ||
          'Could not submit your review.',
      );
    } finally {
      setSubmittingReview(false);
    }
  };

  if (!product) {
    return (
      <View className="flex-1 pt-5">
        {loading ? (
          <View
            accessibilityRole="progressbar"
            accessibilityLabel="Loading product details"
            className="gap-3"
          >
            <SkeletonBlock className="aspect-square w-full rounded-[24px]" />
            <SkeletonBlock className="h-5 w-3/4" />
            <SkeletonBlock className="h-4 w-1/2" />
          </View>
        ) : (
          <Text accessibilityRole="alert" className="text-sm text-danger">
            {productError || 'Product details are unavailable.'}
          </Text>
        )}
      </View>
    );
  }

  return (
    <ScrollView
      className="flex-1"
      contentContainerClassName="pb-10 pt-4"
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={refreshProduct} />
      }
    >
      {productError ? (
        <View className="mb-4 rounded-xl border border-danger/20 bg-surface p-3">
          <Text accessibilityRole="alert" className="text-xs text-danger">
            {productError}
          </Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => setRetryKey(current => current + 1)}
            className="mt-2 self-start"
          >
            <Text className="text-xs font-bold text-primary">Try again</Text>
          </Pressable>
        </View>
      ) : loading ? (
        <View
          accessibilityRole="progressbar"
          accessibilityLabel="Loading full product details"
          className="mb-3 gap-2"
        >
          <SkeletonBlock className="h-4 w-40" />
          <SkeletonBlock className="h-3 w-56" />
        </View>
      ) : null}

      <View className="overflow-hidden rounded-[24px] border border-secondary/35 bg-surface shadow-sm">
        <View className="aspect-square items-center justify-center bg-background">
          {image && !imageFailed ? (
            <Image
              source={{ uri: image }}
              className="h-full w-full"
              resizeMode="contain"
              onError={() => setImageFailed(true)}
              accessible
              accessibilityLabel={product.name || 'Fashion item'}
            />
          ) : (
            <Text className="text-sm font-semibold text-muted">
              Image unavailable
            </Text>
          )}
          {discount > 0 ? (
            <Text className="absolute left-3 top-3 rounded-full bg-primary px-3 py-1.5 text-xs font-extrabold text-surface">
              {discount}% OFF
            </Text>
          ) : null}
          {images.length > 1 ? (
            <Text className="absolute bottom-3 right-3 rounded-full bg-surface/90 px-3 py-1 text-[10px] font-bold text-primary-dark">
              {imageIndex + 1} / {images.length}
            </Text>
          ) : null}
        </View>
      </View>

      {images.length > 1 ? (
        <ScrollView
          horizontal
          className="mt-3"
          contentContainerClassName="gap-2"
          showsHorizontalScrollIndicator={false}
          accessibilityLabel="Product images"
        >
          {images.map((imageUri, index) => (
            <Pressable
              key={`${imageUri}-${index}`}
              accessibilityRole="button"
              accessibilityLabel={`Show product image ${index + 1}`}
              accessibilityState={{ selected: imageIndex === index }}
              onPress={() => {
                setImageIndex(index);
                setImageFailed(false);
              }}
              className={`h-16 w-16 overflow-hidden rounded-xl border-2 bg-surface ${
                imageIndex === index ? 'border-primary' : 'border-border'
              }`}
            >
              <Image
                source={{ uri: imageUri }}
                className="h-full w-full"
                resizeMode="contain"
              />
            </Pressable>
          ))}
        </ScrollView>
      ) : null}

      <View className="mt-4 rounded-[24px] border border-secondary/30 bg-surface p-4">
        <View className="flex-row flex-wrap gap-2">
          {[product.gender, product.category, product.subcategory]
            .filter(Boolean)
            .slice(0, 3)
            .map(tag => (
              <Text
                key={tag}
                className="rounded-full bg-background px-3 py-1 text-[10px] font-semibold text-primary"
              >
                {tag}
              </Text>
            ))}
        </View>
        <Text className="mt-3 text-2xl font-extrabold leading-8 text-primary-dark">
          {product.name || 'Fashion Hub style'}
        </Text>
        <View className="mt-2 flex-row items-center">
          <Text className="text-sm font-bold text-secondary">★★★★★</Text>
          <Text className="ml-2 text-xs font-bold text-text">
            {rating > 0 ? rating.toFixed(1) : 'New'}
          </Text>
          <Text className="mx-2 text-muted">·</Text>
          <Text
            className={`text-xs font-bold ${
              stock === 0 ? 'text-danger' : 'text-success'
            }`}
          >
            {stock === 0 ? 'Out of stock' : 'In stock'}
          </Text>
        </View>
        <View className="mt-4 flex-row flex-wrap items-baseline gap-2 border-b border-secondary/30 pb-4">
          <Text className="text-3xl font-extrabold text-primary">
            {formatPrice(price)}
          </Text>
          {discount > 0 ? (
            <>
              <Text className="text-sm text-muted line-through">
                {formatPrice(mrp)}
              </Text>
              <Text className="rounded-full bg-primary px-3 py-1 text-xs font-extrabold text-surface">
                {discount}% OFF
              </Text>
              <Text className="basis-full text-xs font-semibold text-muted">
                You save {formatPrice(mrp - price)}
              </Text>
            </>
          ) : null}
        </View>

        <ProductOptionsSelector
          product={product}
          variantIndex={variantIndex}
          onSelectVariant={changeVariant}
          selectedSize={selectedSize}
          onSelectSize={sizeValue => {
            setSelectedSize(sizeValue);
            setQuantity(1);
          }}
          quantity={safeQuantity}
          onChangeQuantity={setQuantity}
          stock={stock}
        />

        <View className="mt-5 flex-row gap-2">
          <Pressable
            accessibilityRole="button"
            accessibilityState={{
              disabled: stock === 0 || cartBusy,
              busy: cartBusy && submittingAction !== 'buy',
            }}
            disabled={stock === 0 || cartBusy}
            onPress={() => handleAction('add')}
            className={`min-h-11 flex-1 flex-row items-center justify-center gap-1.5 rounded-full px-2 ${
              stock === 0 ? 'bg-border' : 'bg-primary'
            } ${cartBusy ? 'opacity-80' : ''}`}
          >
            {cartBusy && submittingAction !== 'buy' ? (
              <ActivityIndicator color="#FFFFFF" size="small" />
            ) : (
              <ShoppingCartIcon
                color={stock === 0 ? '#806F76' : '#FFFFFF'}
                size={15}
              />
            )}
            <Text
              numberOfLines={1}
              className={`text-xs font-bold ${
                stock === 0 ? 'text-muted' : 'text-surface'
              }`}
            >
              {cartBusy && submittingAction !== 'buy'
                ? 'Adding to Cart…'
                : 'Add to Cart'}
            </Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{
              disabled: stock === 0 || cartBusy,
              busy: cartBusy && submittingAction === 'buy',
            }}
            disabled={stock === 0 || cartBusy}
            onPress={() => handleAction('buy')}
            className={`min-h-11 flex-1 flex-row items-center justify-center gap-1.5 rounded-full px-2 ${
              stock === 0 ? 'bg-border' : 'bg-secondary'
            } ${cartBusy ? 'opacity-80' : ''}`}
          >
            {cartBusy && submittingAction === 'buy' ? (
              <ActivityIndicator color="#4A1730" size="small" />
            ) : (
              <ZapIcon
                color={stock === 0 ? '#806F76' : '#4A1730'}
                fill={stock === 0 ? 'transparent' : '#4A1730'}
                size={15}
              />
            )}
            <Text
              numberOfLines={1}
              className={`text-xs font-bold ${
                stock === 0 ? 'text-muted' : 'text-primary-dark'
              }`}
            >
              {cartBusy && submittingAction === 'buy'
                ? 'Adding to Cart…'
                : 'Buy Now'}
            </Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={
              wishlistBusy
                ? isWishlisted
                  ? 'Removing product from wishlist'
                  : 'Adding product to wishlist'
                : isWishlisted
                  ? 'Remove product from wishlist'
                  : 'Add product to wishlist'
            }
            accessibilityState={{
              selected: isWishlisted,
              busy: wishlistBusy,
              disabled: wishlistBusy,
            }}
            disabled={wishlistBusy}
            onPress={handleToggleWishlist}
            className={`h-11 w-11 items-center justify-center rounded-full border border-secondary ${
              isWishlisted ? 'bg-primary' : 'bg-surface'
            }`}
          >
            {wishlistBusy ? (
              <ActivityIndicator
                color={isWishlisted ? '#FFFFFF' : '#7A284E'}
                size="small"
              />
            ) : (
              <HeartIcon
                color={isWishlisted ? '#FFFFFF' : '#7A284E'}
                fill={isWishlisted ? '#FFFFFF' : 'transparent'}
                size={18}
              />
            )}
          </Pressable>
        </View>
        {wishlistBusy ? (
          <View className="mt-2.5 flex-row items-center justify-end gap-1.5">
            <ActivityIndicator color="#7A284E" size="small" />
            <Text className="text-xs font-semibold text-primary">
              {isWishlisted
                ? 'Removing from wishlist…'
                : 'Adding to wishlist…'}
            </Text>
          </View>
        ) : null}
      </View>

      <View className="mt-5 rounded-2xl border border-secondary/30 bg-surface p-4">
        <Text className="text-lg font-extrabold text-primary-dark">
          About this style
        </Text>
        <Text className="mt-2 text-sm leading-6 text-text">
          {description ||
            'A thoughtfully selected style from Fashion Hub Dress Studio.'}
        </Text>
        {parseProductOptions(product.highlights).length ? (
          <View className="mt-3 flex-row flex-wrap gap-2">
            {parseProductOptions(product.highlights).map((highlight, index) => (
              <Text
                key={`${String(highlight)}-${index}`}
                className="rounded-full bg-background px-3 py-1 text-[10px] font-semibold text-primary"
              >
                {printable(highlight)}
              </Text>
            ))}
          </View>
        ) : null}
      </View>

      <DetailCard
        title="Product details"
        fields={[
          ['Fabric', product.fabric || product.material || productDetails.Fabric],
          [
            'Color',
            variant?.colorName || variant?.color || product.color || productDetails.Color,
          ],
          ['Neckline', product.neckline || product.neck_type || productDetails.Neckline],
          ['Bottom type', product.bottom_type || productDetails.BottomType],
          ['Work', product.work_type],
          ['Material', product.material || productDetails.material],
        ]}
      />
      <DetailCard
        title="Size & fit"
        fields={[
          ['Fit type', product.fit_type || sizeFitDetails.FitType],
          ['Available sizes', sizes],
          ['Model height', product.modelHeight || sizeFitDetails.ModelHeight],
          ['Model wears', product.modelWears || sizeFitDetails.ModelWears],
          ['Product length', product.gown_length || product.top_length || product.length],
        ]}
      />
      <DetailCard
        title="Care instructions"
        fields={[
          ['Wash care', product.wash_care],
          ['Care instructions', product.care_instructions],
          ['Material', product.material || product.fabric],
        ]}
      />
      <DetailCard
        title="Delivery & exchange"
        fields={[
          ['Dispatch time', product.dispatchTime || 'Fast dispatch'],
          ['Delivery time', product.deliveryTime],
          ['Shipping information', product.shipping_info || product.delivery_info],
          ['Exchange policy', product.exchangePolicy || product.exchange_policy],
        ]}
      />

      <View className="mt-5 rounded-2xl border border-secondary/30 bg-surface p-4">
        <View className="flex-row items-center justify-between gap-3">
          <Text className="text-lg font-extrabold text-primary-dark">
            Customer reviews
          </Text>
          {reviewsLoading ? (
            <SkeletonBlock className="h-3 w-12 rounded-full" />
          ) : null}
        </View>
        {reviewEligibilityError ? (
          <Text accessibilityRole="alert" className="mt-2 text-xs text-danger">
            {reviewEligibilityError}
          </Text>
        ) : null}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={
            hasSubmittedReview ? 'Review already submitted' : 'Write a review'
          }
          accessibilityState={{
            disabled: reviewEligibilityLoading || hasSubmittedReview,
            busy: reviewEligibilityLoading,
          }}
          disabled={reviewEligibilityLoading || hasSubmittedReview}
          onPress={openReviewForm}
          className={`mt-3 min-h-11 items-center justify-center rounded-full px-4 ${
            hasSubmittedReview ? 'bg-border' : 'bg-primary'
          }`}
        >
          <Text
            className={`text-xs font-bold ${
              hasSubmittedReview ? 'text-muted' : 'text-surface'
            }`}
          >
            {reviewEligibilityLoading
              ? 'Checking review eligibility…'
              : hasSubmittedReview
                ? 'Review already submitted'
                : 'Write a review'}
          </Text>
        </Pressable>
        {reviewsError ? (
          <View className="mt-3">
            <Text accessibilityRole="alert" className="text-xs text-danger">
              {reviewsError}
            </Text>
            <Pressable
              accessibilityRole="button"
              onPress={() => setReviewsRetryKey(current => current + 1)}
              className="mt-2 self-start"
            >
              <Text className="text-xs font-bold text-primary">Try again</Text>
            </Pressable>
          </View>
        ) : reviews.length ? (
          <ScrollView
            horizontal
            pagingEnabled
            snapToInterval={reviewCardWidth + 12}
            decelerationRate="fast"
            contentContainerClassName="mt-3 gap-3"
            showsHorizontalScrollIndicator={false}
            nestedScrollEnabled
            accessibilityLabel="Customer reviews"
          >
            {reviews.map(review => (
              <View
                key={review.id}
                style={{ width: reviewCardWidth }}
                className="rounded-xl border border-border p-3"
              >
                <View className="flex-row items-center justify-between">
                  <Text className="text-sm font-bold text-primary-dark">
                    {review.user_name || 'Customer'}
                  </Text>
                  <Text className="text-xs font-bold text-secondary">
                    {'★'.repeat(
                      Math.max(0, Math.min(5, Number(review.rating) || 0)),
                    )}
                  </Text>
                </View>
                <Text className="mt-2 text-sm leading-5 text-text">
                  {review.comment || 'Shared their experience.'}
                </Text>
                {review.review_image ? (
                  <Image
                    source={{
                      uri: getProductImageUri({ image: review.review_image }),
                    }}
                    className="mt-3 h-44 w-full rounded-lg bg-background"
                    resizeMode="cover"
                    accessibilityLabel={`${review.user_name || 'Customer'} review image`}
                  />
                ) : null}
              </View>
            ))}
          </ScrollView>
        ) : reviewsLoading ? (
          <View
            accessibilityRole="progressbar"
            accessibilityLabel="Loading customer reviews"
            className="mt-3 gap-2"
          >
            <SkeletonBlock className="h-3 w-3/4" />
            <SkeletonBlock className="h-3 w-full" />
            <SkeletonBlock className="h-3 w-1/2" />
          </View>
        ) : (
          <Text className="mt-2 text-sm text-muted">
            No customer reviews yet.
          </Text>
        )}
      </View>

      <View className="mt-5 rounded-2xl border border-secondary/30 bg-surface p-4">
        <View className="flex-row items-center justify-between gap-3">
          <View className="flex-1">
            <Text className="text-lg font-extrabold text-primary-dark">
              Related products
            </Text>
            <Text className="mt-1 text-xs text-muted">
              More styles from {product.category || 'this collection'}
            </Text>
          </View>
        </View>
        {relatedLoading ? (
          <View
            accessibilityRole="progressbar"
            accessibilityLabel="Loading related products"
            className="mt-3"
          >
            <SkeletonBlock className="h-64 w-56 rounded-2xl" />
          </View>
        ) : relatedError ? (
          <View className="mt-3">
            <Text accessibilityRole="alert" className="text-xs text-danger">
              {relatedError}
            </Text>
            <Pressable
              accessibilityRole="button"
              onPress={() => setRelatedRetryKey(current => current + 1)}
              className="mt-2 self-start"
            >
              <Text className="text-xs font-bold text-primary">Try again</Text>
            </Pressable>
          </View>
        ) : filteredRelatedProducts.length ? (
          <ScrollView
            horizontal
            className="mt-3"
            contentContainerClassName="gap-3"
            showsHorizontalScrollIndicator={false}
            accessibilityLabel="Related products"
          >
            {filteredRelatedProducts.map(item => {
              const itemId = getProductId(item);
              return (
                <ProductCard
                  key={String(itemId)}
                  product={item}
                  onAddToCart={onAddToCart}
                  onBuyNow={onBuyNow}
                  onOpenProduct={onOpenProduct}
                  onToggleWishlist={onToggleWishlist}
                  isWishlisted={wishlistIds.has(String(itemId))}
                  isWishlistPending={pendingWishlistIds.has(String(itemId))}
                  isAddingToCart={addingCartIds.has(String(itemId))}
                  style={relatedCardStyle}
                />
              );
            })}
          </ScrollView>
        ) : (
          <Text className="mt-3 text-sm text-muted">
            No other styles are available in this category yet.
          </Text>
        )}
      </View>

      <Modal
        visible={showReviewForm}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => {
          if (!submittingReview) setShowReviewForm(false);
        }}
      >
        <View className="flex-1 items-center justify-center bg-black/55 px-4">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close review form"
            onPress={() => {
              if (!submittingReview) setShowReviewForm(false);
            }}
            className="absolute inset-0"
          />
          <View className="w-full max-w-[480px] rounded-[24px] border border-secondary/40 bg-surface p-5">
            <Text className="text-xl font-extrabold text-primary-dark">
              Write a review
            </Text>
            <Text className="mt-1 text-xs text-muted">
              Share your experience with {product.name || 'this style'}.
            </Text>
            <Text className="mt-4 text-xs font-bold text-text">Your name</Text>
            <TextInput
              accessibilityLabel="Review name"
              value={reviewName}
              onChangeText={setReviewName}
              editable={!submittingReview}
              className="mt-2 rounded-xl border border-border bg-background px-3 py-3 text-sm text-text"
              placeholder="Enter your name"
              placeholderTextColor="#806F76"
            />
            <Text className="mt-4 text-xs font-bold text-text">Your rating</Text>
            <View className="mt-2 flex-row gap-2">
              {[1, 2, 3, 4, 5].map(star => (
                <Pressable
                  key={star}
                  accessibilityRole="radio"
                  accessibilityLabel={`${star} star${star === 1 ? '' : 's'}`}
                  accessibilityState={{ selected: reviewRating === star }}
                  disabled={submittingReview}
                  onPress={() => setReviewRating(star)}
                  className="h-10 w-10 items-center justify-center rounded-full border border-secondary/40 bg-background"
                >
                  <Text
                    className={`text-xl ${
                      star <= reviewRating ? 'text-secondary' : 'text-border'
                    }`}
                  >
                    ★
                  </Text>
                </Pressable>
              ))}
            </View>
            <Text className="mt-4 text-xs font-bold text-text">Your review</Text>
            <TextInput
              accessibilityLabel="Review comment"
              value={reviewComment}
              onChangeText={setReviewComment}
              editable={!submittingReview}
              multiline
              maxLength={2000}
              textAlignVertical="top"
              className="mt-2 min-h-28 rounded-xl border border-border bg-background px-3 py-3 text-sm text-text"
              placeholder="Tell other shoppers about the fit, fabric and feel."
              placeholderTextColor="#806F76"
            />
            {reviewSubmitError ? (
              <Text accessibilityRole="alert" className="mt-3 text-xs text-danger">
                {reviewSubmitError}
              </Text>
            ) : null}
            <View className="mt-5 flex-row gap-2">
              <Pressable
                accessibilityRole="button"
                disabled={submittingReview}
                onPress={() => setShowReviewForm(false)}
                className="min-h-11 flex-1 items-center justify-center rounded-full border border-secondary"
              >
                <Text className="text-xs font-bold text-primary-dark">Cancel</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Submit review"
                accessibilityState={{ busy: submittingReview }}
                disabled={submittingReview}
                onPress={submitReview}
                className="min-h-11 flex-1 items-center justify-center rounded-full bg-primary"
              >
                {submittingReview ? (
                  <ActivityIndicator color="#FFFFFF" size="small" />
                ) : (
                  <Text className="text-xs font-bold text-surface">
                    Submit review
                  </Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}
