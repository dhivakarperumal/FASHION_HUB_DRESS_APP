import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import ArrowLeftIcon from 'lucide-react-native/icons/arrow-left';
import CheckIcon from 'lucide-react-native/icons/check';
import ChevronDownIcon from 'lucide-react-native/icons/chevron-down';
import CreditCardIcon from 'lucide-react-native/icons/credit-card';
import MinusIcon from 'lucide-react-native/icons/minus';
import PlusIcon from 'lucide-react-native/icons/plus';
import PackageIcon from 'lucide-react-native/icons/package';
import ReceiptTextIcon from 'lucide-react-native/icons/receipt-text';
import SearchIcon from 'lucide-react-native/icons/search';
import Trash2Icon from 'lucide-react-native/icons/trash-2';
import UserRoundIcon from 'lucide-react-native/icons/user-round';
import XIcon from 'lucide-react-native/icons/x';
import GlobalSearchFilter from '../Components/GlobalSearchFilter/GlobalSearchFilter';
import ImagePageHeader from '../Commencomponents/ImagePageHeader';
import { SkeletonList } from '../../Components/Skeleton';
import api, { API_BASE_URL } from '../../api';
import { colors } from '../../theme/colors';

const EMPTY_CUSTOMER = {
  customer_id: '',
  name: '',
  phone: '',
  email: '',
  address: '',
  city: '',
  district: '',
  state: '',
  pincode: '',
};
const PAYMENT_METHODS = ['Cash', 'UPI', 'Card', 'Bank Transfer', 'Cheque', 'Other'];
const EMPTY_PRODUCT = {
  product_id: '',
  product_name: '',
  color: '',
  size: '',
  category: '',
  quantity: 1,
  price: 0,
  image: '',
};

function formatCurrency(value) {
  const amount = Number(value);
  return `₹${(Number.isFinite(amount) ? amount : 0).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function getProductVariants(product) {
  if (!product) return [];
  const selectedColors = Array.isArray(product.selectedColors) ? product.selectedColors : [];
  const selectedSizes = Array.isArray(product.selectedSizes) ? product.selectedSizes : [];
  const variants = Array.isArray(product.variants) && product.variants.length
    ? product.variants
    : selectedColors.map((color) => ({ color, colorName: color, sizes: selectedSizes }));

  return variants.map((variant) => {
    const color = String(variant.color ?? variant.colorName ?? '');
    const sizes = Array.isArray(variant.sizes) && variant.sizes.length
      ? variant.sizes
      : selectedSizes.length
        ? selectedSizes
        : Object.keys(variant.sizesStock || {});
    return {
      color,
      colorName: String(variant.colorName || color),
      sizes: [...new Set(sizes.map((size) => String(size).trim()).filter(Boolean))],
      sizesStock: variant.sizesStock && typeof variant.sizesStock === 'object'
        ? variant.sizesStock
        : {},
    };
  }).filter((variant) => variant.color);
}

function getAvailableStock(product, color, size) {
  if (!product || !color || !size) return null;
  const variant = getProductVariants(product).find(
    (item) => item.color === color || item.colorName === color,
  );
  const normalize = (value) => String(value ?? '').trim().toLowerCase();
  const sizeStock = variant?.sizesStock || {};
  const stockKey = Object.keys(sizeStock).find(
    (key) => normalize(key) === normalize(size),
  );
  let rawStock = stockKey == null ? undefined : sizeStock[stockKey];
  if (rawStock == null) {
    const quantities = product.quantities && typeof product.quantities === 'object'
      ? product.quantities
      : {};
    const colorValues = [variant?.color, variant?.colorName, color].filter(Boolean);
    const flatKey = Object.keys(quantities).find((key) => (
      colorValues.some((value) => normalize(key) === normalize(`${size}-${value}`))
    ));
    if (flatKey != null) {
      rawStock = quantities[flatKey];
    } else {
      const colorKey = Object.keys(quantities).find((key) => (
        colorValues.some((value) => normalize(key) === normalize(value))
      ));
      const colorStock = colorKey == null ? null : quantities[colorKey];
      if (colorStock && typeof colorStock === 'object' && !Array.isArray(colorStock)) {
        const nestedSizeKey = Object.keys(colorStock).find(
          (key) => normalize(key) === normalize(size),
        );
        if (nestedSizeKey != null) rawStock = colorStock[nestedSizeKey];
      }
    }
  }
  const stock = Number(rawStock);
  return rawStock == null || rawStock === '' || !Number.isSafeInteger(stock) || stock < 0
    ? null
    : stock;
}

function getProductPrice(product) {
  const candidates = [
    product?.final_selling_price,
    product?.sellingPrice,
    product?.offer_price,
    product?.mrp,
  ];
  const price = candidates.map(Number).find((value) => Number.isFinite(value) && value > 0);
  return price || 0;
}

function getProductImage(product) {
  const origin = API_BASE_URL.replace(/\/api\/?$/i, '');
  const source = product?.image_url
    || product?.imageUrl
    || product?.primary_image
    || product?.image
    || product?.product_image
    || product?.image_path
    || product?.thumbnail_url
    || product?.thumbnail
    || product?.product_images
    || product?.images
    || product?.photos;

  const normalize = (value) => {
    if (Array.isArray(value)) return value.map(normalize).find(Boolean) || null;
    if (value && typeof value === 'object') {
      return normalize(value.url || value.uri || value.src || value.image_url || value.image || value.path);
    }
    if (typeof value !== 'string' || !value.trim()) return null;
    const image = value.trim();
    if (image.startsWith('[') || image.startsWith('{')) {
      try {
        return normalize(JSON.parse(image));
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

  return normalize(source);
}

function formatCardPrice(value) {
  const amount = Number(value);
  const safe = Number.isFinite(amount) ? amount : 0;
  const hasDecimals = Math.abs(safe - Math.round(safe)) > 0.004;
  return `₹${safe.toLocaleString('en-IN', {
    minimumFractionDigits: hasDecimals ? 2 : 0,
    maximumFractionDigits: hasDecimals ? 2 : 0,
  })}`;
}

function isHexColor(value) {
  return /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(String(value || '').trim());
}

function ProductCard({ product, addedQuantity, onAdd }) {
  const [imageFailed, setImageFailed] = useState(false);
  const imageUri = getProductImage(product);
  const price = getProductPrice(product);
  const mrp = Number(product?.mrp);
  const hasDiscount = Number.isFinite(mrp) && mrp > price && price > 0;
  const discountPercent = hasDiscount ? Math.round(((mrp - price) / mrp) * 100) : 0;
  const variants = getProductVariants(product);
  const hexSwatches = variants
    .map((variant) => String(variant.color || '').trim())
    .filter(isHexColor);
  const hasStock = product?.total_stock != null
    && product.total_stock !== ''
    && Number.isFinite(Number(product.total_stock));
  const totalStock = hasStock ? Math.max(0, Number(product.total_stock)) : 0;
  const isOutOfStock = hasStock && totalStock <= 0;
  const isLowStock = hasStock && totalStock > 0 && totalStock < 10;
  const metaParts = [];
  if (hexSwatches.length === 0 && variants.length > 0) {
    metaParts.push(`${variants.length} ${variants.length === 1 ? 'color' : 'colors'}`);
  }
  if (hasStock && totalStock > 0) {
    metaParts.push(`${totalStock} in stock`);
  } else if (!hasStock && metaParts.length === 0 && product?.product_code) {
    metaParts.push(String(product.product_code));
  }
  const metaText = metaParts.join(' · ');
  const isAdded = addedQuantity > 0;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Add ${product.name || 'product'}`}
      accessibilityState={{ selected: isAdded }}
      onPress={onAdd}
      className={`w-[48.5%] overflow-hidden rounded-[20px] border bg-surface shadow-sm active:opacity-90 active:scale-[0.98] ${
        isAdded ? 'border-primary/70' : 'border-border'
      }`}
    >
      <View className="p-1.5 pb-0">
        <View className="relative h-[156px] w-full items-center justify-center overflow-hidden rounded-[15px] bg-[#FAF3EE]">
          {imageUri && !imageFailed ? (
            <Image
              accessibilityLabel={product.name || 'Product image'}
              className="h-full w-full"
              onError={() => setImageFailed(true)}
              resizeMode="cover"
              source={{ uri: imageUri }}
            />
          ) : imageUri && imageFailed ? (
            <Image
              accessibilityLabel="Fashion Hub product image placeholder"
              className="h-full w-full"
              resizeMode="cover"
              source={require('../../Images/mobilelogoapp.png')}
            />
          ) : (
            <View className="h-12 w-12 items-center justify-center rounded-2xl border border-secondary/25 bg-surface/80">
              <PackageIcon color={colors.secondary} size={24} strokeWidth={1.8} />
            </View>
          )}

          {discountPercent >= 1 ? (
            <View className="absolute left-2 top-2 rounded-full border border-[#FFE8AD]/55 bg-primary-dark/90 px-2 py-0.5">
              <Text className="text-[9px] font-extrabold tracking-[0.4px] text-[#FFE8AD]">
                {discountPercent}% OFF
              </Text>
            </View>
          ) : null}

          {isAdded ? (
            <View className="absolute right-2 top-2 flex-row items-center gap-1 rounded-full border border-[#FFE8AD]/80 bg-primary px-2 py-0.5 shadow-sm">
              <CheckIcon color="#FFE8AD" size={10} strokeWidth={3} />
              <Text className="text-[10px] font-extrabold text-surface">
                {addedQuantity}
              </Text>
            </View>
          ) : null}

          {isOutOfStock || isLowStock ? (
            <View
              className={`absolute bottom-2 left-2 rounded-full px-2 py-0.5 ${
                isOutOfStock
                  ? 'bg-danger/90'
                  : 'border border-warning/35 bg-surface/95'
              }`}
            >
              <Text
                className={`text-[9px] font-extrabold ${
                  isOutOfStock ? 'text-surface' : 'text-warning'
                }`}
              >
                {isOutOfStock ? 'Out of stock' : `Only ${totalStock} left`}
              </Text>
            </View>
          ) : null}
        </View>
      </View>

      <View className="flex-1 justify-between px-3 pb-3 pt-2.5">
        <View>
          <Text
            numberOfLines={1}
            className="text-[9.5px] font-bold uppercase tracking-[0.8px] text-secondary-dark"
          >
            {product.category || 'Uncategorized'}
          </Text>
          <Text
            numberOfLines={2}
            className="mt-0.5 min-h-[34px] text-[12.5px] font-extrabold leading-[17px] text-text"
          >
            {product.name || 'Product'}
          </Text>
          {hexSwatches.length > 0 || metaText ? (
            <View className="mt-1.5 min-h-[14px] flex-row items-center gap-1.5">
              {hexSwatches.length > 0 ? (
                <View className="flex-row items-center gap-1">
                  {hexSwatches.slice(0, 3).map((hex, index) => (
                    <View
                      key={`${hex}-${index}`}
                      className="h-2.5 w-2.5 rounded-full border border-black/15"
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                  {hexSwatches.length > 3 ? (
                    <Text className="text-[9.5px] font-semibold text-muted">
                      +{hexSwatches.length - 3}
                    </Text>
                  ) : null}
                </View>
              ) : null}
              {metaText ? (
                <Text numberOfLines={1} className="min-w-0 flex-1 text-[10px] font-medium text-muted">
                  {metaText}
                </Text>
              ) : null}
            </View>
          ) : null}
        </View>

        <View className="mt-2.5">
          <View className="flex-row flex-wrap items-baseline gap-x-1.5 gap-y-0.5">
            <Text
              numberOfLines={1}
              className="text-[15px] font-black leading-[19px] text-primary-dark"
            >
              {formatCardPrice(price)}
            </Text>
            {hasDiscount ? (
              <Text
                numberOfLines={1}
                className="text-[10.5px] font-medium text-muted line-through"
              >
                {formatCardPrice(mrp)}
              </Text>
            ) : null}
          </View>

          <View
            className={`mt-2 h-9 w-full flex-row items-center justify-center gap-1.5 rounded-xl ${
              isAdded
                ? 'border border-primary/30 bg-[#F6EBF0]'
                : 'bg-primary'
            }`}
          >
            <PlusIcon
              color={isAdded ? colors.primary : colors.surface}
              size={13}
              strokeWidth={2.5}
            />
            <Text
              className={`text-[11px] font-bold tracking-[0.2px] ${
                isAdded ? 'text-primary' : 'text-surface'
              }`}
            >
              {isAdded ? 'Add more' : 'Add to bill'}
            </Text>
          </View>
        </View>
      </View>
    </Pressable>
  );
}

function CartProductImage({ uri, name }) {
  const [imageFailed, setImageFailed] = useState(false);

  return (
    <View className="h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[#FAF3EE]">
      {uri && !imageFailed ? (
        <Image
          accessibilityLabel={`${name || 'Product'} image`}
          className="h-full w-full"
          onError={() => setImageFailed(true)}
          resizeMode="cover"
          source={{ uri }}
        />
      ) : (
        <PackageIcon color={colors.secondary} size={21} strokeWidth={1.8} />
      )}
    </View>
  );
}

function Field({
  label,
  value,
  onChangeText,
  placeholder,
  keyboardType = 'default',
  multiline = false,
  onBlur,
  editable = true,
}) {
  return (
    <View className="flex-1">
      <Text className="mb-1.5 text-xs font-bold text-text">{label}</Text>
      <TextInput
        accessibilityLabel={label}
        className={`rounded-xl border border-border bg-background px-3.5 py-3 text-sm text-text ${
          multiline ? 'min-h-20' : 'min-h-12'
        }`}
        editable={editable}
        keyboardType={keyboardType}
        multiline={multiline}
        onBlur={onBlur}
        onChangeText={onChangeText}
        placeholder={placeholder || label}
        placeholderTextColor={colors.muted}
        textAlignVertical={multiline ? 'top' : 'center'}
        value={value == null ? '' : String(value)}
      />
    </View>
  );
}

function ChoiceButton({ label, value, placeholder, onPress, disabled = false }) {
  return (
    <View className="flex-1">
      <Text className="mb-1.5 text-xs font-bold text-text">{label}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        disabled={disabled}
        onPress={onPress}
        className="min-h-12 flex-row items-center justify-between rounded-xl border border-border bg-background px-3.5 py-3 disabled:opacity-50"
      >
        <Text numberOfLines={1} className={`flex-1 text-sm ${value ? 'text-text' : 'text-muted'}`}>
          {value || placeholder || `Select ${label.toLowerCase()}`}
        </Text>
        <ChevronDownIcon color={colors.muted} size={17} />
      </Pressable>
    </View>
  );
}

function SelectionSheet({
  visible,
  title,
  items,
  onClose,
  onSelect,
  variant = 'default',
}) {
  const isCustomerPicker = variant === 'customer';
  const [query, setQuery] = useState('');
  const filteredItems = items.filter((item) => (
    `${item.label} ${item.detail || ''}`.toLowerCase().includes(query.trim().toLowerCase())
  ));

  useEffect(() => {
    if (!visible) setQuery('');
  }, [visible]);

  return (
    <Modal
      animationType="slide"
      onRequestClose={onClose}
      statusBarTranslucent
      transparent
      visible={visible}
    >
      <View className="flex-1 justify-end bg-black/40">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close selection"
          className="absolute inset-0"
          onPress={onClose}
        />
        <View className="max-h-[78%] rounded-t-[26px] bg-surface px-5 pb-8 pt-3">
          <View className="mb-4 h-1 w-[38px] self-center rounded-full bg-border" />
          <View className="mb-4 flex-row items-center justify-between gap-3">
            <View className="min-w-0 flex-1">
              <Text className="text-lg font-extrabold text-primary-dark">{title}</Text>
              {isCustomerPicker ? (
                <Text className="mt-1 text-xs text-muted">
                  {items.length} saved {items.length === 1 ? 'customer' : 'customers'}
                </Text>
              ) : null}
            </View>
            <Pressable accessibilityLabel="Close" onPress={onClose} className="p-2">
              <XIcon color={colors.muted} size={20} />
            </Pressable>
          </View>
          {isCustomerPicker ? (
            <View className="mb-3 min-h-12 flex-row items-center gap-2 rounded-xl border border-border bg-background px-3">
              <SearchIcon color={colors.muted} size={17} />
              <TextInput
                accessibilityLabel="Search saved customers"
                autoCapitalize="none"
                onChangeText={setQuery}
                placeholder="Search name, phone, or email"
                placeholderTextColor={colors.muted}
                value={query}
                className="min-w-0 flex-1 py-2.5 text-sm text-text"
              />
              {query ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Clear customer search"
                  onPress={() => setQuery('')}
                  className="h-8 w-8 items-center justify-center rounded-full"
                >
                  <XIcon color={colors.muted} size={15} />
                </Pressable>
              ) : null}
            </View>
          ) : null}
          <ScrollView
            className="shrink"
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {filteredItems.map((item) => {
              if (!isCustomerPicker) {
                return (
                  <Pressable
                    accessibilityRole="button"
                    key={String(item.value)}
                    onPress={() => {
                      onSelect(item);
                      onClose();
                    }}
                    className="mb-2 flex-row items-center justify-between rounded-xl border border-border bg-background px-3.5 py-3.5"
                  >
                    <View className="min-w-0 flex-1">
                      <Text numberOfLines={1} className="text-sm font-bold text-text">
                        {item.label}
                      </Text>
                      {item.detail ? (
                        <Text numberOfLines={1} className="mt-1 text-xs text-muted">
                          {item.detail}
                        </Text>
                      ) : null}
                    </View>
                    {item.selected ? <CheckIcon color={colors.primary} size={18} /> : null}
                  </Pressable>
                );
              }

              const initials = String(item.label)
                .trim()
                .split(/\s+/)
                .slice(0, 2)
                .map((part) => part.charAt(0))
                .join('')
                .toUpperCase() || 'C';

              return (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Select customer ${item.label}`}
                  accessibilityState={{ selected: Boolean(item.selected) }}
                  key={String(item.value)}
                  onPress={() => {
                    onSelect(item);
                    onClose();
                  }}
                  className={`mb-2 flex-row items-center gap-3 rounded-xl border px-3.5 py-3 ${
                    item.selected
                      ? 'border-primary/35 bg-primary/5'
                      : 'border-border bg-surface'
                  }`}
                >
                  <View className={`h-11 w-11 shrink-0 items-center justify-center rounded-full ${
                    item.selected ? 'bg-primary' : 'bg-[#F4E9ED]'
                  }`}>
                    <Text className={`text-xs font-extrabold ${
                      item.selected ? 'text-surface' : 'text-primary'
                    }`}>
                      {initials}
                    </Text>
                  </View>
                  <View className="min-w-0 flex-1">
                    <Text numberOfLines={1} className="text-sm font-bold text-text">
                      {item.label}
                    </Text>
                    {item.detail ? (
                      <Text numberOfLines={1} className="mt-1 text-xs text-muted">
                        {item.detail}
                      </Text>
                    ) : null}
                  </View>
                  {item.selected ? (
                    <View className="h-7 w-7 items-center justify-center rounded-full bg-primary">
                      <CheckIcon color={colors.surface} size={15} strokeWidth={2.5} />
                    </View>
                  ) : (
                    <View className="h-5 w-5 rounded-full border border-border" />
                  )}
                </Pressable>
              );
            })}
            {filteredItems.length === 0 ? (
              <View className="items-center rounded-xl bg-background px-4 py-8">
                <UserRoundIcon color={colors.muted} size={23} />
                <Text className="mt-2 text-sm font-bold text-text">
                  {isCustomerPicker ? 'No customers found' : 'No matching options'}
                </Text>
                <Text className="mt-1 text-center text-xs text-muted">
                  {isCustomerPicker
                    ? 'Try another name, phone number, or email.'
                    : 'Try a different search.'}
                </Text>
              </View>
            ) : null}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

function Section({ title, subtitle, Icon, children }) {
  return (
    <View className="mb-4 overflow-hidden rounded-2xl border border-border bg-surface">
      <View className="flex-row items-center border-b border-border bg-primary/5 px-4 py-4">
        <View className="mr-3 h-10 w-10 items-center justify-center rounded-xl bg-primary">
          <Icon color={colors.surface} size={19} />
        </View>
        <View className="min-w-0 flex-1">
          <Text className="text-base font-extrabold text-text">{title}</Text>
          {subtitle ? <Text className="mt-1 text-xs text-muted">{subtitle}</Text> : null}
        </View>
      </View>
      <View className="gap-4 p-4">{children}      </View>
      </View>
  );
}

function BillCreatedDialog({ bill, onCancel, onViewBills }) {
  const alreadyExists = Boolean(bill?.alreadyExists);

  return (
    <Modal
      animationType="fade"
      onRequestClose={onCancel}
      statusBarTranslucent
      transparent
      visible={Boolean(bill)}
    >
      <View className="flex-1 items-center justify-center bg-black/55 px-6">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Dismiss bill confirmation"
          className="absolute inset-0"
          onPress={onCancel}
        />
        <View className="w-full max-w-[420px] rounded-3xl border border-border bg-surface p-6 shadow-2xl">
          <View className="h-14 w-14 items-center justify-center self-center rounded-full bg-success/10">
            <CheckIcon color={colors.success} size={27} strokeWidth={2.5} />
          </View>
          <Text className="mt-4 text-center text-xl font-black text-text">
            {alreadyExists ? 'Bill already exists' : 'Bill created'}
          </Text>
          <Text className="mt-2 text-center text-sm leading-6 text-muted">
            {alreadyExists
              ? 'This take order already has a bill.'
              : 'Your bill has been created successfully.'}
          </Text>
          {bill?.orderNo ? (
            <View className="mt-4 rounded-xl border border-border bg-background px-4 py-3">
              <Text className="text-center text-[10px] font-bold uppercase tracking-wider text-muted">
                Bill number
              </Text>
              <Text className="mt-1 text-center text-base font-extrabold text-primary">
                {bill.orderNo}
              </Text>
            </View>
          ) : null}
          <View className="mt-6 flex-row gap-3">
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Cancel bill confirmation"
              onPress={onCancel}
              className="h-12 flex-1 items-center justify-center rounded-xl border border-border bg-surface active:opacity-75"
            >
              <Text className="text-sm font-bold text-text">Cancel</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="View bills"
              onPress={onViewBills}
              className="h-12 flex-1 items-center justify-center rounded-xl bg-primary active:opacity-80"
            >
              <Text className="text-sm font-extrabold text-surface">View Bills</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

export default function CreatenewBilling({ onNavigate }) {
  const insets = useSafeAreaInsets();
  const scrollViewRef = useRef(null);
  const [currentStep, setCurrentStep] = useState(1);
  const [catalogProducts, setCatalogProducts] = useState([]);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [catalogError, setCatalogError] = useState('');
  const [registeredCustomers, setRegisteredCustomers] = useState([]);
  const [customerError, setCustomerError] = useState('');
  const [customer, setCustomer] = useState({ ...EMPTY_CUSTOMER });
  const [selectedProductId, setSelectedProductId] = useState('');
  const [selectedColor, setSelectedColor] = useState('');
  const [selectedSize, setSelectedSize] = useState('');
  const [selectedQuantity, setSelectedQuantity] = useState(1);
  const [productSearch, setProductSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [cart, setCart] = useState([]);
  const [showCustomerPicker, setShowCustomerPicker] = useState(false);
  const [showVariantSheet, setShowVariantSheet] = useState(false);
  const [showPaymentPicker, setShowPaymentPicker] = useState(false);
  const [discountInput, setDiscountInput] = useState('');
  const [gstRateInput, setGstRateInput] = useState('0');
  const [taxMode, setTaxMode] = useState('Tax Exclusive');
  const [paymentMethod, setPaymentMethod] = useState('Cash');
  const [cashCollectedInput, setCashCollectedInput] = useState('');
  const [cashCollectedEdited, setCashCollectedEdited] = useState(false);
  const [phoneLookupLoading, setPhoneLookupLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [billSuccess, setBillSuccess] = useState(null);

  useEffect(() => {
    scrollViewRef.current?.scrollTo({ y: 0, animated: true });
  }, [currentStep]);

  const loadCatalog = useCallback(async () => {
    setCatalogLoading(true);
    setCatalogError('');
    try {
      let page = 1;
      let totalPages = 1;
      const products = [];
      do {
        const { data } = await api.get('/products/mine', { params: { page, limit: 100 } });
        if (!Array.isArray(data?.products)) {
          throw new Error('The server returned an invalid product catalog.');
        }
        products.push(...data.products);
        totalPages = Math.max(1, Number(data.pagination?.totalPages) || 1);
        page += 1;
      } while (page <= totalPages);
      setCatalogProducts(products.filter((product) => product.status === 'Active'));
    } catch (error) {
      setCatalogError(error?.message || 'Could not load catalog products.');
    } finally {
      setCatalogLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCatalog();
  }, [loadCatalog]);

  useEffect(() => {
    let active = true;
    api.get('/auth/users')
      .then(({ data }) => {
        if (!Array.isArray(data?.users)) {
          throw new Error('The registered users response must include a users list.');
        }
        if (active) {
          setRegisteredCustomers(data.users
            .filter((user) => String(user.role).toLowerCase() === 'user')
            .map((user) => ({
              ...user,
              fullName: user.name || user.username || '',
              mobile: user.phone || '',
            })));
        }
      })
      .catch((error) => {
        if (active) setCustomerError(error?.message || 'Could not load saved customers.');
      });
    return () => {
      active = false;
    };
  }, []);

  const selectedProduct = catalogProducts.find(
    (product) => String(product.id) === selectedProductId,
  );
  const variants = useMemo(() => getProductVariants(selectedProduct), [selectedProduct]);
  const selectedVariant = variants.find(
    (variant) => variant.color === selectedColor || variant.colorName === selectedColor,
  );
  const availableSizes = selectedVariant?.sizes || (
    variants.length === 0 && Array.isArray(selectedProduct?.selectedSizes)
      ? selectedProduct.selectedSizes.map(String)
      : []
  );
  const selectedStockByVariant = getAvailableStock(selectedProduct, selectedColor, selectedSize);
  const rawProductStock = Number(selectedProduct?.total_stock);
  const productStock = variants.length === 0
    && selectedProduct?.total_stock != null
    && selectedProduct.total_stock !== ''
    && Number.isSafeInteger(rawProductStock)
    && rawProductStock >= 0
    ? rawProductStock
    : null;
  const selectedStock = selectedStockByVariant ?? productStock;

  const subtotal = cart.reduce(
    (sum, product) => sum + (Number(product.price) || 0) * (Number(product.quantity) || 1),
    0,
  );
  const parsedDiscount = discountInput.trim() === '' ? 0 : Number(discountInput);
  const validDiscount = Number.isFinite(parsedDiscount) && parsedDiscount >= 0 && parsedDiscount <= subtotal;
  const parsedGstRate = gstRateInput.trim() === '' ? Number.NaN : Number(gstRateInput);
  const validGstRate = Number.isFinite(parsedGstRate) && parsedGstRate >= 0 && parsedGstRate <= 100;
  const taxableSubtotal = Math.max(0, subtotal - (validDiscount ? parsedDiscount : 0));
  const gstRate = validGstRate ? parsedGstRate : 0;
  const gst = validDiscount && validGstRate && gstRate > 0
    ? taxMode === 'Tax Inclusive'
      ? Math.round((taxableSubtotal * gstRate / (100 + gstRate)) * 100) / 100
      : Math.round(taxableSubtotal * gstRate) / 100
    : 0;
  const total = Math.round((
    taxMode === 'Tax Inclusive' ? taxableSubtotal : taxableSubtotal + gst
  ) * 100) / 100;
  const cashCollected = cashCollectedEdited
    ? (cashCollectedInput.trim() === '' ? Number.NaN : Number(cashCollectedInput))
    : total;
  const validCashCollected = Number.isFinite(cashCollected) && cashCollected >= 0 && cashCollected <= total;
  const productPrice = getProductPrice(selectedProduct);
  const selectedCartQuantity = cart.reduce((quantity, product) => (
    String(product.product_id) === selectedProductId
      && product.color === selectedColor
      && product.size === selectedSize
      ? quantity + product.quantity
      : quantity
  ), 0);
  const remainingStock = selectedStock == null
    ? null
    : Math.max(0, selectedStock - selectedCartQuantity);
  const canAddProduct = Boolean(selectedProduct)
    && (!variants.length || Boolean(selectedColor))
    && (availableSizes.length === 0 || Boolean(selectedSize))
    && Number.isSafeInteger(selectedQuantity)
    && selectedQuantity > 0
    && (remainingStock == null || selectedQuantity <= remainingStock);
  const productCategories = useMemo(() => [...new Set(
    catalogProducts.map((product) => String(product.category || 'Uncategorized')),
  )].sort((a, b) => a.localeCompare(b)), [catalogProducts]);
  const filteredProducts = useMemo(() => {
    const query = productSearch.trim().toLowerCase();
    return catalogProducts.filter((product) => (
      (!categoryFilter || String(product.category || 'Uncategorized') === categoryFilter)
      && [product.name, product.category, product.product_code]
        .some((value) => String(value || '').toLowerCase().includes(query))
    ));
  }, [catalogProducts, categoryFilter, productSearch]);

  const updateCustomer = (field, value) => {
    setCustomer((current) => ({ ...current, [field]: value, customer_id: '' }));
  };

  const lookupCustomer = async () => {
    const phone = customer.phone.replace(/\D/g, '');
    if (phone.length < 7 || phone.length > 15) return;
    setPhoneLookupLoading(true);
    setCustomerError('');
    try {
      const { data } = await api.get('/billings/customer', { params: { phone } });
      if (!data?.customer) return;
      setCustomer((current) => {
        if (current.phone.replace(/\D/g, '') !== phone) return current;
        const saved = data.customer;
        return {
          ...current,
          customer_id: saved.customer_id == null ? current.customer_id : String(saved.customer_id),
          name: saved.name || current.name,
          phone: saved.phone || current.phone,
          email: saved.email || current.email,
          address: saved.address || current.address,
          city: saved.city || current.city,
          district: saved.district || current.district,
          state: saved.state || current.state,
          pincode: saved.pincode || current.pincode,
        };
      });
    } catch (error) {
      setCustomerError(error?.message || 'Could not look up that customer.');
    } finally {
      setPhoneLookupLoading(false);
    }
  };

  const selectCustomer = (item) => {
    const saved = registeredCustomers.find((user) => String(user.id) === String(item.value));
    if (!saved) return;
    setCustomer({
      customer_id: String(saved.id),
      name: saved.fullName,
      phone: saved.mobile,
      email: saved.email || '',
      address: saved.address || '',
      city: saved.city || '',
      district: saved.district || '',
      state: saved.state || '',
      pincode: saved.pincode || '',
    });
    setCustomerError('');
  };

  const selectProduct = (item) => {
    const product = catalogProducts.find((row) => String(row.id) === String(item.value));
    const nextVariants = getProductVariants(product);
    setSelectedProductId(String(item.value));
    setSelectedQuantity(1);
    setSelectedColor(nextVariants.length === 1 ? nextVariants[0].color : '');
    setSelectedSize(
      nextVariants.length === 1 && nextVariants[0].sizes.length === 1
        ? nextVariants[0].sizes[0]
        : '',
    );
  };

  const openProductOptions = (product) => {
    selectProduct({ value: product.id });
    setShowVariantSheet(true);
    setSaveError('');
  };

  const addProduct = () => {
    if (!selectedProduct || !canAddProduct) return;
    const nextProduct = {
      ...EMPTY_PRODUCT,
      product_id: String(selectedProduct.id),
      product_name: selectedProduct.name || 'Product',
      color: selectedColor,
      size: selectedSize,
      category: selectedProduct.category || '',
      price: productPrice,
      stock: selectedStock,
      quantity: selectedQuantity,
      image: getProductImage(selectedProduct) || '',
    };
    setCart((current) => {
      const index = current.findIndex((product) => (
        product.product_id === nextProduct.product_id
        && product.color === nextProduct.color
        && product.size === nextProduct.size
      ));
      if (index < 0) return [...current, nextProduct];
      return current.map((product, productIndex) => (
        productIndex === index
          ? {
              ...product,
              quantity: selectedStock == null
                ? product.quantity + selectedQuantity
                : Math.min(product.quantity + selectedQuantity, selectedStock),
            }
          : product
      ));
    });
    setSelectedProductId('');
    setSelectedColor('');
    setSelectedSize('');
    setSelectedQuantity(1);
    setShowVariantSheet(false);
  };

  const resetForm = () => {
    setCurrentStep(1);
    setCustomer({ ...EMPTY_CUSTOMER });
    setCart([]);
    setSelectedProductId('');
    setSelectedColor('');
    setSelectedSize('');
    setSelectedQuantity(1);
    setProductSearch('');
    setCategoryFilter('');
    setDiscountInput('');
    setGstRateInput('0');
    setTaxMode('Tax Exclusive');
    setPaymentMethod('Cash');
    setCashCollectedInput('');
    setCashCollectedEdited(false);
    setSaveError('');
  };

  const changeQuantity = (index, delta) => {
    setCart((current) => current.map((item, itemIndex) => {
      if (itemIndex !== index) return item;
      const quantity = item.quantity + delta;
      if (!Number.isSafeInteger(quantity) || quantity < 1) return item;
      if (item.stock != null && quantity > item.stock) return item;
      return { ...item, quantity };
    }));
  };

  const continueToPreview = () => {
    if (cart.length === 0) {
      setSaveError('Select at least one product before continuing.');
      return;
    }
    setSaveError('');
    setCurrentStep(2);
  };

  const continueToCustomer = () => {
    if (cart.length === 0) {
      setSaveError('Add at least one product to the bill.');
      return;
    }
    setSaveError('');
    setCurrentStep(3);
  };

  const continueToSummary = () => {
    if (!customer.name.trim() || !customer.phone.trim()) {
      setSaveError('Enter the customer name and phone number before continuing to summary.');
      return;
    }
    setSaveError('');
    setCurrentStep(4);
  };

  const openBillPreview = () => {
    setSaveError('');
    setCurrentStep(2);
  };

  const changeStep = (step) => {
    if (step > 1 && cart.length === 0) {
      setSaveError('Select at least one product before changing tabs.');
      return;
    }
    if (step > 3 && (!customer.name.trim() || !customer.phone.trim())) {
      setSaveError('Enter the customer name and phone number before opening summary.');
      return;
    }
    setSaveError('');
    setCurrentStep(step);
  };

  const saveBill = async () => {
    setSaveError('');
    if (!customer.name.trim() || !customer.phone.trim()) {
      setSaveError('Enter the customer name and phone number.');
      return;
    }
    if (cart.length === 0) {
      setSaveError('Add at least one product to the bill.');
      return;
    }
    if (!validDiscount) {
      setSaveError('Discount must be between zero and the product subtotal.');
      return;
    }
    if (!validGstRate) {
      setSaveError('Enter a valid GST percentage between 0 and 100.');
      return;
    }
    if (!validCashCollected) {
      setSaveError('Collected amount must be between zero and the bill total.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        customers: [{
          ...customer,
          name: customer.name.trim(),
          phone: customer.phone.trim(),
          email: customer.email.trim(),
        }],
        products: cart.map((product) => ({
          product_id: Number(product.product_id),
          quantity: Number(product.quantity) || 1,
          color: product.color,
          size: product.size,
        })),
        exchanges: [],
        payment_type: 'FULL_PAYMENT',
        discount_amount: parsedDiscount,
        gst_rate: gstRate,
        tax_mode: taxMode,
        cash_collected_amount: cashCollected,
        cash_collection_method: paymentMethod,
      };
      const { data } = await api.post('/billings', payload);
      resetForm();
      setBillSuccess({
        alreadyExists: Boolean(data?.already_exists),
        orderNo: data?.order_no || '',
      });
    } catch (error) {
      setSaveError(error?.response?.data?.message || error?.message || 'Could not save the bill.');
    } finally {
      setSaving(false);
    }
  };

  const customerItems = registeredCustomers.map((user) => ({
    label: user.fullName || user.mobile || 'Customer',
    detail: user.mobile || user.email || '',
    value: user.id,
    selected: String(customer.customer_id) === String(user.id),
  }));
  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      className="flex-1"
    >
      <View className="flex-1">
      <ScrollView
        ref={scrollViewRef}
        className="flex-1"
        contentContainerStyle={{
          paddingBottom: Math.max(insets.bottom, 12) + 96,
        }}
        keyboardShouldPersistTaps="handled"
        stickyHeaderIndices={[0]}
        showsVerticalScrollIndicator={false}
      >
      <ImagePageHeader
        title="Create New Bill"
        subtitle="Products, customer details & payment"
        backLabel="Back to billing"
        onBack={() => {
          resetForm();
          onNavigate?.('Billing');
        }}
      />

      <View className="w-full max-w-[1080px] self-center px-4">
      <View className="mb-4 flex-row gap-2">
        {['Products', 'Preview', 'Customer', 'Summary'].map((label, index) => {
          const step = index + 1;
          const active = currentStep === step;
          const complete = currentStep > step;
          return (
            <Pressable
              key={label}
              accessibilityRole="tab"
              accessibilityLabel={`${label} tab`}
              accessibilityState={{ selected: active }}
              onPress={() => changeStep(step)}
              className={`min-h-12 flex-1 flex-row items-center justify-center gap-1.5 rounded-xl border px-1.5 ${
                active || complete ? 'border-primary bg-primary/10' : 'border-border bg-surface'
              }`}
            >
              <View className={`h-5 w-5 items-center justify-center rounded-full ${active || complete ? 'bg-primary' : 'bg-border'}`}>
                <Text className="text-[10px] font-bold text-surface">{complete ? '✓' : step}</Text>
              </View>
              <Text numberOfLines={1} className={`text-[10px] font-bold ${active || complete ? 'text-primary' : 'text-muted'}`}>
                {label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {currentStep === 3 ? (
      <Section title="Customer details" subtitle="Add the customer for this invoice." Icon={UserRoundIcon}>
        {customerItems.length > 0 ? (
          <ChoiceButton
            label="Saved customer (optional)"
            value={customerItems.find((item) => item.selected)?.label}
            placeholder="Enter manually or choose a saved customer"
            onPress={() => setShowCustomerPicker(true)}
          />
        ) : null}
        {customerError ? <Text className="text-xs text-danger">{customerError}</Text> : null}
        <View className="gap-3">
          <Field label="Customer name *" value={customer.name} onChangeText={(value) => updateCustomer('name', value)} />
          <View className="flex-row items-end gap-2">
            <View className="flex-1">
              <Field
                label="Phone number *"
                value={customer.phone}
                onChangeText={(value) => updateCustomer('phone', value)}
                keyboardType="phone-pad"
                onBlur={lookupCustomer}
              />
            </View>
            {phoneLookupLoading ? <ActivityIndicator className="mb-3" color={colors.primary} /> : null}
          </View>
          <Field label="Email address" value={customer.email} onChangeText={(value) => updateCustomer('email', value)} keyboardType="email-address" />
          <Field label="Street address" value={customer.address} onChangeText={(value) => updateCustomer('address', value)} multiline />
          <View className="flex-row gap-3">
            <Field label="City" value={customer.city} onChangeText={(value) => updateCustomer('city', value)} />
            <Field label="District" value={customer.district} onChangeText={(value) => updateCustomer('district', value)} />
          </View>
          <View className="flex-row gap-3">
            <Field label="State" value={customer.state} onChangeText={(value) => updateCustomer('state', value)} />
            <Field label="Pincode" value={customer.pincode} onChangeText={(value) => updateCustomer('pincode', value)} keyboardType="number-pad" />
          </View>
        </View>
      </Section>
      ) : null}

      {currentStep === 1 ? (
      <View className="mb-4 gap-4">
        {catalogLoading ? (
          <SkeletonList variant="product" count={4} />
        ) : catalogError ? (
          <View>
            <Text className="text-xs text-danger">{catalogError}</Text>
            <Pressable onPress={loadCatalog} className="mt-3 self-start rounded-lg bg-primary px-4 py-2.5">
              <Text className="text-xs font-bold text-surface">Try again</Text>
            </Pressable>
          </View>
        ) : (
          <>
            <GlobalSearchFilter
              value={productSearch}
              onSearchChange={setProductSearch}
              fields={[
                {
                  key: 'category',
                  label: 'Category',
                  type: 'select',
                  options: [
                    { label: 'All categories', value: '' },
                    ...productCategories.map((category) => ({
                      label: category,
                      value: category,
                    })),
                  ],
                },
              ]}
              appliedFilters={categoryFilter ? { category: categoryFilter } : {}}
              onApplyFilters={(filters) => setCategoryFilter(filters.category || '')}
              onResetFilters={() => setCategoryFilter('')}
              filteredCount={filteredProducts.length}
            />
            {filteredProducts.length > 0 ? (
              <View className="flex-row flex-wrap justify-between gap-y-3.5">
                {filteredProducts.map((product) => {
                  const addedQuantity = cart.reduce((quantity, item) => (
                    String(item.product_id) === String(product.id) ? quantity + item.quantity : quantity
                  ), 0);
                  return (
                    <ProductCard
                      key={product.id}
                      product={product}
                      addedQuantity={addedQuantity}
                      onAdd={() => openProductOptions(product)}
                    />
                  );
                })}
              </View>
            ) : (
              <Text className="py-5 text-center text-sm text-muted">
                {productSearch ? 'No matching products found.' : 'No active products are available.'}
              </Text>
            )}
          </>
        )}
      </View>
      ) : null}

      {currentStep === 4 ? (
      <>
      <Section title="Invoice items" subtitle={`${cart.length} ${cart.length === 1 ? 'item' : 'items'} added`} Icon={ReceiptTextIcon}>
        {cart.length === 0 ? (
          <Text className="py-5 text-center text-sm text-muted">Choose a catalog product to start this bill.</Text>
        ) : cart.map((product, index) => (
          <View key={`${product.product_id}-${product.color}-${product.size}-${index}`} className="rounded-xl border border-border bg-background p-3.5">
            <View className="flex-row items-start justify-between gap-3">
              <CartProductImage uri={product.image} name={product.product_name} />
              <View className="min-w-0 flex-1">
                <Text numberOfLines={2} className="text-sm font-bold text-text">{product.product_name}</Text>
                <Text className="mt-1 text-xs text-muted">
                  {[product.category, product.color && `Color: ${product.color}`, product.size && `Size: ${product.size}`].filter(Boolean).join(' · ') || 'Catalog item'}
                </Text>
                <Text className="mt-1 text-xs font-bold text-primary">{formatCurrency(product.price)} each</Text>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Remove ${product.product_name}`}
                onPress={() => setCart((current) => current.filter((_, itemIndex) => itemIndex !== index))}
                className="h-9 w-9 items-center justify-center rounded-lg bg-danger/10"
              >
                <Trash2Icon color={colors.danger} size={17} />
              </Pressable>
            </View>
            <View className="mt-3 flex-row items-center justify-between border-t border-border pt-3">
              <View className="flex-row items-center gap-3">
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Decrease quantity for ${product.product_name}`}
                  disabled={product.quantity <= 1}
                  onPress={() => changeQuantity(index, -1)}
                  className="h-8 w-8 items-center justify-center rounded-lg border border-border bg-surface disabled:opacity-40"
                >
                  <MinusIcon color={colors.primary} size={15} />
                </Pressable>
                <Text
                  accessibilityLabel={`Quantity for ${product.product_name}`}
                  className="min-w-5 text-center text-sm font-bold text-text"
                >
                  {product.quantity}
                </Text>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Increase quantity for ${product.product_name}`}
                  disabled={product.stock != null && product.quantity >= product.stock}
                  onPress={() => changeQuantity(index, 1)}
                  className="h-8 w-8 items-center justify-center rounded-lg border border-border bg-surface disabled:opacity-40"
                >
                  <PlusIcon color={colors.primary} size={15} />
                </Pressable>
              </View>
              <Text className="text-sm font-black text-text">
                {formatCurrency(product.price * product.quantity)}
              </Text>
            </View>
          </View>
        ))}
      </Section>

      <Section title="Payment & bill summary" subtitle="Set payment, discount, and tax details." Icon={CreditCardIcon}>
        <ChoiceButton
          label="Payment method"
          value={paymentMethod}
          onPress={() => setShowPaymentPicker(true)}
        />
        <View className="flex-row gap-3">
          <Field
            label="Discount (₹)"
            value={discountInput}
            onChangeText={setDiscountInput}
            keyboardType="decimal-pad"
            placeholder="0.00"
          />
          <Field
            label="GST percentage"
            value={gstRateInput}
            onChangeText={setGstRateInput}
            keyboardType="decimal-pad"
            placeholder="0"
          />
        </View>
        <View className="flex-row gap-2">
          {['Tax Exclusive', 'Tax Inclusive'].map((mode) => {
            const active = taxMode === mode;
            return (
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                key={mode}
                onPress={() => setTaxMode(mode)}
                className={`flex-1 rounded-xl border px-3 py-3 ${active ? 'border-primary bg-primary/10' : 'border-border bg-background'}`}
              >
                <Text className={`text-center text-xs font-bold ${active ? 'text-primary' : 'text-muted'}`}>{mode}</Text>
              </Pressable>
            );
          })}
        </View>
        <Field
          label="Amount collected now (₹)"
          value={cashCollectedEdited ? cashCollectedInput : String(total.toFixed(2))}
          onChangeText={(value) => {
            setCashCollectedInput(value);
            setCashCollectedEdited(true);
          }}
          keyboardType="decimal-pad"
          placeholder="0.00"
        />
        {!validDiscount ? <Text className="text-xs font-semibold text-danger">Discount cannot exceed the product subtotal.</Text> : null}
        {!validGstRate ? <Text className="text-xs font-semibold text-danger">GST must be between 0 and 100 percent.</Text> : null}
        <View className="gap-2 rounded-xl bg-background p-4">
          <View className="flex-row justify-between">
            <Text className="text-sm text-muted">Subtotal</Text>
            <Text className="text-sm font-semibold text-text">{formatCurrency(subtotal)}</Text>
          </View>
          <View className="flex-row justify-between">
            <Text className="text-sm text-muted">Discount</Text>
            <Text className="text-sm font-semibold text-text">−{formatCurrency(validDiscount ? parsedDiscount : 0)}</Text>
          </View>
          <View className="flex-row justify-between">
            <Text className="text-sm text-muted">GST ({gstRate}%)</Text>
            <Text className="text-sm font-semibold text-text">{formatCurrency(gst)}</Text>
          </View>
          <View className="mt-1 flex-row justify-between border-t border-border pt-3">
            <Text className="text-base font-extrabold text-text">Total bill</Text>
            <Text className="text-lg font-black text-primary">{formatCurrency(total)}</Text>
          </View>
        </View>
      </Section>
      </>
      ) : null}

      {currentStep === 2 ? (
        <View className="mb-4 gap-3">
          <View className="flex-row items-center gap-3 px-1">
            <View className="h-10 w-10 items-center justify-center rounded-xl bg-primary">
              <ReceiptTextIcon color={colors.surface} size={19} />
            </View>
            <View className="min-w-0 flex-1">
              <Text className="text-base font-extrabold text-text">Preview bill</Text>
              <Text className="mt-1 text-xs text-muted">
                Review products before adding customer details.
              </Text>
            </View>
          </View>

          <View className="rounded-xl border border-border bg-background p-4">
            <Text className="text-[10px] font-extrabold uppercase tracking-wider text-muted">Customer</Text>
            <Text className="mt-1 text-sm font-bold text-text">
              {customer.name || 'Customer details not added yet'}
            </Text>
            <Text className="mt-1 text-xs text-muted">
              {customer.phone || 'Phone number not added yet'}
            </Text>
            {customer.email ? <Text className="mt-1 text-xs text-muted">{customer.email}</Text> : null}
            {[customer.address, customer.city, customer.district, customer.state, customer.pincode]
              .filter(Boolean).length > 0 ? (
              <Text className="mt-1 text-xs text-muted">
                {[customer.address, customer.city, customer.district, customer.state, customer.pincode]
                  .filter(Boolean).join(', ')}
              </Text>
            ) : null}
          </View>

          <View className="gap-2">
            {cart.map((product, index) => (
              <View
                key={`${product.product_id}-${product.color}-${product.size}-${index}`}
                className="flex-row items-start justify-between gap-3 rounded-xl border border-border bg-background p-3.5"
              >
                <CartProductImage uri={product.image} name={product.product_name} />
                <View className="min-w-0 flex-1">
                  <Text className="text-sm font-bold text-text">{product.product_name}</Text>
                  <Text className="mt-1 text-xs text-muted">
                    {[product.color && `Color: ${product.color}`, product.size && `Size: ${product.size}`]
                      .filter(Boolean).map((detail) => ` · ${detail}`).join('')}
                  </Text>
                  <Text className="mt-1 text-[10px] font-semibold text-muted">
                    {formatCurrency(product.price)} each
                  </Text>
                </View>
                <View className="items-end gap-2">
                  <View className="flex-row items-center gap-2">
                    <Text className="text-sm font-bold text-text">
                      {formatCurrency(product.price * product.quantity)}
                    </Text>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`Remove ${product.product_name}`}
                      onPress={() => setCart((current) => current.filter((_, itemIndex) => itemIndex !== index))}
                      className="h-7 w-7 items-center justify-center rounded-lg bg-danger/10"
                    >
                      <Trash2Icon color={colors.danger} size={14} />
                    </Pressable>
                  </View>
                  <View className="flex-row items-center gap-2">
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`Decrease quantity for ${product.product_name}`}
                      disabled={product.quantity <= 1}
                      onPress={() => changeQuantity(index, -1)}
                      className="h-7 w-7 items-center justify-center rounded-lg border border-border bg-surface disabled:opacity-40"
                    >
                      <MinusIcon color={colors.primary} size={14} />
                    </Pressable>
                    <Text
                      accessibilityLabel={`Quantity for ${product.product_name}`}
                      className="min-w-4 text-center text-xs font-bold text-text"
                    >
                      {product.quantity}
                    </Text>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`Increase quantity for ${product.product_name}`}
                      disabled={product.stock != null && product.quantity >= product.stock}
                      onPress={() => changeQuantity(index, 1)}
                      className="h-7 w-7 items-center justify-center rounded-lg border border-border bg-surface disabled:opacity-40"
                    >
                      <PlusIcon color={colors.primary} size={14} />
                    </Pressable>
                  </View>
                </View>
              </View>
            ))}
          </View>
        </View>
      ) : null}

      {saveError ? (
        <View className="mb-3 rounded-xl border border-danger/30 bg-danger/5 px-4 py-3">
          <Text className="text-sm font-semibold text-danger">{saveError}</Text>
        </View>
      ) : null}

      <Modal
        animationType="slide"
        onRequestClose={() => setShowVariantSheet(false)}
        statusBarTranslucent
        transparent
        visible={showVariantSheet}
      >
        <View className="flex-1 justify-end bg-black/45">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close product options"
            className="absolute inset-0"
            onPress={() => setShowVariantSheet(false)}
          />
          <View
            className="max-h-[82%] rounded-t-[26px] bg-surface px-5 pt-3"
            style={{ paddingBottom: Math.max(insets.bottom, 20) }}
          >
            <View className="mb-4 h-1 w-[38px] self-center rounded-full bg-border" />
            <View className="mb-4 flex-row items-start justify-between gap-3">
              <View className="min-w-0 flex-1">
                <Text className="text-[10px] font-extrabold uppercase tracking-wider text-primary">
                  Product options
                </Text>
                <Text numberOfLines={2} className="mt-1 text-lg font-extrabold text-text">
                  {selectedProduct?.name || 'Select options'}
                </Text>
                <Text className="mt-1 text-sm font-bold text-primary">
                  {formatCurrency(productPrice)}
                </Text>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Close product options"
                onPress={() => setShowVariantSheet(false)}
                className="h-9 w-9 items-center justify-center rounded-full bg-background"
              >
                <XIcon color={colors.muted} size={19} />
              </Pressable>
            </View>

            <ScrollView
              className="shrink"
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              {variants.length > 0 ? (
                <View className="mb-4">
                  <Text className="mb-2 text-xs font-bold text-text">Choose color</Text>
                  <View className="flex-row flex-wrap gap-2">
                    {variants.map((variant) => {
                      const selected = selectedColor === variant.color;
                      return (
                        <Pressable
                          accessibilityRole="button"
                          accessibilityState={{ selected }}
                          key={variant.color}
                          onPress={() => {
                            setSelectedColor(variant.color);
                            setSelectedQuantity(1);
                            setSelectedSize(variant.sizes.length === 1 ? variant.sizes[0] : '');
                          }}
                          className={`rounded-full border px-3.5 py-2 ${
                            selected ? 'border-primary bg-primary' : 'border-border bg-background'
                          }`}
                        >
                          <Text className={`text-xs font-bold ${selected ? 'text-surface' : 'text-text'}`}>
                            {variant.colorName}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>
              ) : null}

              {availableSizes.length > 0 ? (
                <View className="mb-4">
                  <Text className="mb-2 text-xs font-bold text-text">Choose size</Text>
                  <View className="flex-row flex-wrap gap-2">
                    {availableSizes.map((size) => {
                      const selected = selectedSize === String(size);
                      return (
                        <Pressable
                          accessibilityRole="button"
                          accessibilityState={{ selected }}
                          key={String(size)}
                          onPress={() => {
                            setSelectedSize(String(size));
                            setSelectedQuantity(1);
                          }}
                          className={`min-w-11 items-center rounded-lg border px-3.5 py-2.5 ${
                            selected ? 'border-primary bg-primary' : 'border-border bg-background'
                          }`}
                        >
                          <Text className={`text-xs font-bold ${selected ? 'text-surface' : 'text-text'}`}>
                            {size}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>
              ) : null}

              {remainingStock != null ? (
                <Text className="mb-3 text-xs font-semibold text-muted">
                  {remainingStock} available in this variant
                </Text>
              ) : null}

              <View className="mb-3 flex-row items-center justify-between rounded-xl bg-background px-3 py-2.5">
                <View>
                  <Text className="text-xs font-bold text-text">Quantity</Text>
                  <Text className="mt-0.5 text-[10px] text-muted">Choose how many to add</Text>
                </View>
                <View className="flex-row items-center gap-3">
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Decrease quantity"
                    disabled={selectedQuantity <= 1}
                    onPress={() => setSelectedQuantity((quantity) => Math.max(1, quantity - 1))}
                    className="h-9 w-9 items-center justify-center rounded-lg border border-border bg-surface disabled:opacity-40"
                  >
                    <MinusIcon color={colors.primary} size={16} />
                  </Pressable>
                  <Text accessibilityLabel={`Selected quantity ${selectedQuantity}`} className="min-w-5 text-center text-sm font-bold text-text">
                    {selectedQuantity}
                  </Text>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Increase quantity"
                    disabled={remainingStock != null && selectedCartQuantity + selectedQuantity >= selectedStock}
                    onPress={() => setSelectedQuantity((quantity) => quantity + 1)}
                    className="h-9 w-9 items-center justify-center rounded-lg border border-border bg-surface disabled:opacity-40"
                  >
                    <PlusIcon color={colors.primary} size={16} />
                  </Pressable>
                </View>
              </View>
            </ScrollView>

            <Pressable
              accessibilityRole="button"
              disabled={!canAddProduct}
              accessibilityLabel={`Add ${selectedQuantity} ${selectedQuantity === 1 ? 'item' : 'items'} to bill`}
              onPress={addProduct}
              className="mt-2 h-12 flex-row items-center justify-center gap-2 rounded-xl bg-primary disabled:opacity-50"
            >
              <PlusIcon color={colors.surface} size={18} />
              <Text className="text-sm font-extrabold text-surface">
                {remainingStock === 0
                  ? 'Stock limit reached'
                  : `Add ${selectedQuantity} ${selectedQuantity === 1 ? 'item' : 'items'} to bill`}
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      <SelectionSheet
        visible={showCustomerPicker}
        title="Choose saved customer"
        items={customerItems}
        onClose={() => setShowCustomerPicker(false)}
        onSelect={selectCustomer}
        variant="customer"
      />
      <SelectionSheet
        visible={showPaymentPicker}
        title="Payment method"
        items={PAYMENT_METHODS.map((method) => ({
          label: method,
          value: method,
          selected: paymentMethod === method,
        }))}
        onClose={() => setShowPaymentPicker(false)}
        onSelect={(item) => setPaymentMethod(item.value)}
      />
      </View>
      </ScrollView>

      <BillCreatedDialog
        bill={billSuccess}
        onCancel={() => setBillSuccess(null)}
        onViewBills={() => {
          setBillSuccess(null);
          onNavigate?.('Billing');
        }}
      />

      <View
        className="absolute bottom-0 left-0 right-0 z-20 border-t border-border bg-surface px-4 pt-3 shadow-lg"
        style={{ paddingBottom: Math.max(insets.bottom, 12) }}
      >
        <View className={`w-full max-w-[1080px] self-center flex-row ${currentStep === 3 ? 'gap-2' : 'gap-3'}`}>
          {currentStep > 1 ? (
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                setSaveError('');
                setCurrentStep((step) => step - 1);
              }}
              className={`h-12 ${currentStep === 3 ? 'flex-[0.85]' : 'flex-1'} flex-row items-center justify-center gap-2 rounded-xl border border-border bg-surface`}
            >
              <ArrowLeftIcon color={colors.primary} size={17} />
              <Text numberOfLines={1} className="text-xs font-bold text-primary">Back</Text>
            </Pressable>
          ) : null}
          {currentStep === 1 ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Continue to preview"
              disabled={cart.length === 0}
              onPress={continueToPreview}
              className="h-12 flex-1 flex-row items-center justify-center gap-2 rounded-xl bg-primary disabled:opacity-50"
            >
              <Text className="text-sm font-bold text-surface">Continue to preview</Text>
            </Pressable>
          ) : null}
          {currentStep === 2 ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Continue to customer"
              onPress={continueToCustomer}
              className="h-12 flex-1 flex-row items-center justify-center gap-2 rounded-xl bg-primary"
            >
              <Text numberOfLines={1} adjustsFontSizeToFit className="text-sm font-bold text-surface">
                Continue to customer
              </Text>
            </Pressable>
          ) : null}
          {currentStep === 3 ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Continue to summary"
              onPress={continueToSummary}
              className={`h-12 ${currentStep === 3 ? 'flex-[1.5]' : 'flex-1'} flex-row items-center justify-center gap-2 rounded-xl bg-primary`}
            >
              <Text numberOfLines={1} adjustsFontSizeToFit className="text-[13px] font-bold text-surface">
                Continue to summary
              </Text>
            </Pressable>
          ) : null}
          {currentStep === 4 ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Save bill"
              disabled={saving}
              onPress={saveBill}
              className="h-12 flex-1 flex-row items-center justify-center gap-2 rounded-xl bg-primary disabled:opacity-50"
            >
              {saving ? <ActivityIndicator color={colors.surface} size="small" /> : <CheckIcon color={colors.surface} size={18} />}
              <Text className="text-sm font-extrabold text-surface">{saving ? 'Saving bill…' : 'Save bill'}</Text>
            </Pressable>
          ) : null}
          {currentStep === 3 || currentStep === 4 ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Preview bill"
              disabled={cart.length === 0}
              onPress={openBillPreview}
              className="h-12 flex-1 flex-row items-center justify-center gap-2 rounded-xl border border-primary bg-surface disabled:opacity-50"
            >
              <ReceiptTextIcon color={colors.primary} size={17} />
              <Text numberOfLines={1} className="text-sm font-bold text-primary">
                Preview
              </Text>
            </Pressable>
          ) : null}
        </View>
      </View>
      </View>
    </KeyboardAvoidingView>
  );
}