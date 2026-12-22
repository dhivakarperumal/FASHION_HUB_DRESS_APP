import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Modal,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import ShoppingCartIcon from 'lucide-react-native/icons/shopping-cart';
import XIcon from 'lucide-react-native/icons/x';
import ZapIcon from 'lucide-react-native/icons/zap';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import ProductOptionsSelector from './ProductOptionsSelector';
import {
  formatPrice,
  getProductDescription,
  getProductId,
  getProductImageUris,
  getProductPrice,
  getProductSizes,
  getProductVariants,
  getVariantAvailableStock,
} from '../utils/catalog';

function getQuickDetails(product) {
  const description =
    product?.description && typeof product.description === 'object'
      ? product.description
      : {};
  return [
    ...Object.entries(description.product_details || {}),
    ...Object.entries(description.size_fit || {}),
  ]
    .filter(([, value]) =>
      ['string', 'number', 'boolean'].includes(typeof value) &&
      String(value).trim(),
    )
    .slice(0, 6);
}

export default function ProductQuickView({
  visible,
  product,
  onClose,
  onOpenProduct,
  onAddToCart,
  onBuyNow,
  isAddingToCart = false,
}) {
  const insets = useSafeAreaInsets();
  const [variantIndex, setVariantIndex] = useState(0);
  const [selectedSize, setSelectedSize] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [imageIndex, setImageIndex] = useState(0);
  const [imageFailed, setImageFailed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitAction, setSubmitAction] = useState('');
  const [submitError, setSubmitError] = useState('');
  const busy = submitting || isAddingToCart;
  const productId = getProductId(product);

  const variants = useMemo(() => getProductVariants(product), [product]);
  const variant = variants[variantIndex] || variants[0];
  const sizes = getProductSizes(variant, product);
  const size = selectedSize || sizes[0] || 'Free Size';
  const stock = getVariantAvailableStock(product, variant, size);
  const safeQuantity = Math.min(quantity, stock ?? 99);
  const images = getProductImageUris(product, variant);
  const image = images[imageIndex] || images[0];
  const price = getProductPrice(product);
  const mrp = Number(product?.mrp) || 0;
  const discount =
    mrp > price && mrp > 0 ? Math.round(((mrp - price) / mrp) * 100) : 0;
  const description = getProductDescription(product);
  const details = getQuickDetails(product);

  useEffect(() => {
    if (!visible) return;
    setVariantIndex(0);
    setSelectedSize('');
    setQuantity(1);
    setImageIndex(0);
    setImageFailed(false);
    setSubmitAction('');
    setSubmitError('');
  }, [visible, productId]);

  const selectVariant = index => {
    setVariantIndex(index);
    setSelectedSize('');
    setQuantity(1);
    setImageIndex(0);
    setImageFailed(false);
  };

  const submit = async action => {
    if (stock === 0 || busy) return;
    const handler = action === 'buy' ? onBuyNow : onAddToCart;
    if (!handler) return;
    setSubmitting(true);
    setSubmitAction(action);
    setSubmitError('');
    try {
      const succeeded = await handler(product, variant, size, safeQuantity);
      if (succeeded === false) {
        setSubmitError('Could not update your cart. Review the error above and try again.');
        return;
      }
      onClose();
    } catch (error) {
      setSubmitError(
        error?.message || 'Could not update your cart. Please try again.',
      );
    } finally {
      setSubmitting(false);
      setSubmitAction('');
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View className="flex-1 justify-end bg-primary-dark/55">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close product quick view"
          onPress={onClose}
          className="absolute inset-0"
        />
        <View className="max-h-[92%] overflow-hidden rounded-t-[24px] bg-surface">
          <View className="flex-row items-center justify-between border-b border-secondary/30 bg-primary-dark px-4 py-4">
            <View className="mr-3 flex-1">
              <Text className="text-[10px] font-extrabold uppercase tracking-[1.4px] text-secondary">
                Quick view
              </Text>
              <Text
                accessibilityRole="header"
                numberOfLines={2}
                className="mt-1 font-serif text-xl font-extrabold leading-6 text-surface"
              >
                {product?.name || 'Fashion Hub style'}
              </Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close product quick view"
              onPress={onClose}
              className="h-9 w-9 items-center justify-center rounded-full active:bg-surface/10"
            >
              <XIcon color="#FFFFFF" size={18} />
            </Pressable>
          </View>

          <ScrollView
            className="shrink"
            contentContainerClassName="px-4 pb-5 pt-4"
            showsVerticalScrollIndicator={false}
          >
            <View className="h-[220px] overflow-hidden rounded-xl bg-background">
              {image && !imageFailed ? (
                <Image
                  source={{ uri: image }}
                  className="h-full w-full"
                  resizeMode="contain"
                  onError={() => setImageFailed(true)}
                  accessible
                  accessibilityLabel={`${product?.name || 'Product'} image`}
                />
              ) : (
                <View className="flex-1 items-center justify-center">
                  <Text className="text-sm font-semibold text-muted">
                    Image unavailable
                  </Text>
                </View>
              )}
              {discount > 0 ? (
                <Text className="absolute left-3 top-3 rounded-full bg-primary px-3 py-1 text-xs font-extrabold text-surface">
                  {discount}% OFF
                </Text>
              ) : null}
            </View>
            {images.length > 1 ? (
              <ScrollView
                horizontal
                className="mt-2"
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
                    className={`h-14 w-14 overflow-hidden rounded-lg border-2 bg-background ${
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

            {product?.category ? (
              <Text className="mt-4 text-xs font-bold uppercase tracking-wide text-muted">
                {product.category}
              </Text>
            ) : null}
            <View className="mt-2 flex-row items-center">
              <Text className="text-sm font-bold text-secondary">★★★★★</Text>
              <Text className="ml-2 text-xs font-semibold text-muted">
                {Number(product?.rating ?? product?.ratings) > 0
                  ? Number(product.rating ?? product.ratings).toFixed(1)
                  : 'New'}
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
            <View className="mt-3 flex-row flex-wrap items-baseline gap-2">
              <Text className="text-2xl font-extrabold text-primary">
                {formatPrice(price)}
              </Text>
              {discount > 0 ? (
                <>
                  <Text className="text-sm text-muted line-through">
                    {formatPrice(mrp)}
                  </Text>
                  <Text className="rounded-full bg-primary/10 px-2.5 py-1 text-[10px] font-extrabold text-primary">
                    {discount}% OFF
                  </Text>
                </>
              ) : null}
            </View>
            {description ? (
              <Text
                numberOfLines={4}
                className="mt-3 text-sm leading-5 text-muted"
              >
                {description}
              </Text>
            ) : null}

            <ProductOptionsSelector
              product={product}
              variantIndex={variantIndex}
              onSelectVariant={selectVariant}
              selectedSize={selectedSize}
              onSelectSize={sizeValue => {
                setSelectedSize(sizeValue);
                setQuantity(1);
              }}
              quantity={safeQuantity}
              onChangeQuantity={setQuantity}
              stock={stock}
            />
            {submitError ? (
              <Text accessibilityRole="alert" className="mt-3 text-xs text-danger">
                {submitError}
              </Text>
            ) : null}

            {details.length ? (
              <View className="mt-4 rounded-xl border border-border bg-background/60 p-3">
                <Text className="text-xs font-extrabold uppercase tracking-wide text-primary-dark">
                  Product details
                </Text>
                {details.map(([label, value]) => (
                  <View
                    key={label}
                    className="mt-2 flex-row justify-between gap-3"
                  >
                    <Text numberOfLines={1} className="flex-1 text-xs text-muted">
                      {label.replace(/([A-Z])/g, ' $1').trim()}
                    </Text>
                    <Text
                      numberOfLines={1}
                      className="flex-1 text-right text-xs font-semibold text-text"
                    >
                      {String(value)}
                    </Text>
                  </View>
                ))}
              </View>
            ) : null}

            {onOpenProduct ? (
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  onClose();
                  onOpenProduct(product);
                }}
                className="mt-4 self-start py-2"
              >
                <Text className="text-sm font-bold text-primary underline">
                  View full product details
                </Text>
              </Pressable>
            ) : null}
          </ScrollView>

          <View
            style={{ paddingBottom: Math.max(insets.bottom, 12) }}
            className="flex-row gap-2 border-t border-border bg-surface px-4 pt-3"
          >
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Add selected product option to cart"
              accessibilityState={{ disabled: stock === 0 || busy, busy: busy && submitAction !== 'buy' }}
              disabled={stock === 0 || busy}
              onPress={() => submit('add')}
              className={`min-h-11 flex-1 flex-row items-center justify-center gap-1.5 rounded-xl px-2 ${
                stock === 0 ? 'bg-border' : 'bg-primary'
              } ${busy ? 'opacity-80' : ''}`}
            >
              {busy && submitAction !== 'buy' ? (
                <ActivityIndicator color="#FFFFFF" size="small" />
              ) : (
                <ShoppingCartIcon color={stock === 0 ? '#806F76' : '#FFFFFF'} size={15} />
              )}
              <Text
                numberOfLines={1}
                className={`text-xs font-bold ${
                  stock === 0 ? 'text-muted' : 'text-surface'
                }`}
              >
                {busy && submitAction !== 'buy' ? 'Adding to Cart…' : 'Add to Cart'}
              </Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Buy selected product option now"
              accessibilityState={{ disabled: stock === 0 || busy, busy: busy && submitAction === 'buy' }}
              disabled={stock === 0 || busy}
              onPress={() => submit('buy')}
              className={`min-h-11 flex-1 flex-row items-center justify-center gap-1.5 rounded-xl px-2 ${
                stock === 0 ? 'bg-border' : 'bg-secondary'
              } ${busy ? 'opacity-80' : ''}`}
            >
              {busy && submitAction === 'buy' ? (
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
                {busy && submitAction === 'buy' ? 'Adding to Cart…' : 'Buy Now'}
              </Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}
