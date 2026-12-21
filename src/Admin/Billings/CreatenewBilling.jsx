import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import ArrowLeftIcon from 'lucide-react-native/icons/arrow-left';
import CheckIcon from 'lucide-react-native/icons/check';
import ChevronDownIcon from 'lucide-react-native/icons/chevron-down';
import CreditCardIcon from 'lucide-react-native/icons/credit-card';
import MinusIcon from 'lucide-react-native/icons/minus';
import PlusIcon from 'lucide-react-native/icons/plus';
import ReceiptTextIcon from 'lucide-react-native/icons/receipt-text';
import SearchIcon from 'lucide-react-native/icons/search';
import Trash2Icon from 'lucide-react-native/icons/trash-2';
import UserRoundIcon from 'lucide-react-native/icons/user-round';
import XIcon from 'lucide-react-native/icons/x';
import api from '../../api';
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

function SelectionSheet({ visible, title, items, onClose, onSelect, search, onSearch }) {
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
          <View className="mb-4 flex-row items-center justify-between">
            <Text className="text-lg font-extrabold text-primary-dark">{title}</Text>
            <Pressable accessibilityLabel="Close" onPress={onClose} className="p-2">
              <XIcon color={colors.muted} size={20} />
            </Pressable>
          </View>
          {search ? (
            <View className="mb-3 h-11 flex-row items-center rounded-xl border border-border bg-background px-3">
              <SearchIcon color={colors.muted} size={17} />
              <TextInput
                className="ml-2 flex-1 text-sm text-text"
                onChangeText={(value) => {
                  setQuery(value);
                  onSearch?.(value);
                }}
                placeholder="Search..."
                placeholderTextColor={colors.muted}
                value={query}
              />
            </View>
          ) : null}
          <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
            {filteredItems.map((item) => (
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
                  <Text numberOfLines={1} className="text-sm font-bold text-text">{item.label}</Text>
                  {item.detail ? (
                    <Text numberOfLines={1} className="mt-1 text-xs text-muted">{item.detail}</Text>
                  ) : null}
                </View>
                {item.selected ? <CheckIcon color={colors.primary} size={18} /> : null}
              </Pressable>
            ))}
            {filteredItems.length === 0 ? (
              <Text className="py-8 text-center text-sm text-muted">No matching options.</Text>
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
      <View className="gap-4 p-4">{children}</View>
    </View>
  );
}

export default function CreatenewBilling({ onNavigate }) {
  const [catalogProducts, setCatalogProducts] = useState([]);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [catalogError, setCatalogError] = useState('');
  const [registeredCustomers, setRegisteredCustomers] = useState([]);
  const [customerError, setCustomerError] = useState('');
  const [customer, setCustomer] = useState({ ...EMPTY_CUSTOMER });
  const [selectedProductId, setSelectedProductId] = useState('');
  const [selectedColor, setSelectedColor] = useState('');
  const [selectedSize, setSelectedSize] = useState('');
  const [cart, setCart] = useState([]);
  const [showProductPicker, setShowProductPicker] = useState(false);
  const [showCustomerPicker, setShowCustomerPicker] = useState(false);
  const [showColorPicker, setShowColorPicker] = useState(false);
  const [showSizePicker, setShowSizePicker] = useState(false);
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
  const availableColors = variants.map((variant) => ({
    label: variant.colorName,
    value: variant.color,
  }));
  const availableSizeItems = availableSizes.map((size) => ({
    label: String(size),
    value: String(size),
  }));
  const selectedStock = getAvailableStock(selectedProduct, selectedColor, selectedSize);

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
  const canAddProduct = Boolean(selectedProduct)
    && (!variants.length || Boolean(selectedColor))
    && (availableSizes.length === 0 || Boolean(selectedSize))
    && (selectedStock == null || selectedCartQuantity < selectedStock);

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
    setSelectedColor(nextVariants.length === 1 ? nextVariants[0].color : '');
    setSelectedSize(
      nextVariants.length === 1 && nextVariants[0].sizes.length === 1
        ? nextVariants[0].sizes[0]
        : '',
    );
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
          ? { ...product, quantity: product.quantity + 1 }
          : product
      ));
    });
    setSelectedProductId('');
    setSelectedColor('');
    setSelectedSize('');
  };

  const resetForm = () => {
    setCustomer({ ...EMPTY_CUSTOMER });
    setCart([]);
    setSelectedProductId('');
    setSelectedColor('');
    setSelectedSize('');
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
      const quantity = Math.max(1, item.quantity + delta);
      return item.stock != null ? { ...item, quantity: Math.min(quantity, item.stock) } : { ...item, quantity };
    }));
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
      Alert.alert(
        'Bill created',
        data?.already_exists
          ? 'This take order already has a bill.'
          : `Bill created successfully${data?.order_no ? `: ${data.order_no}` : '.'}`,
        [{ text: 'View Bills', onPress: () => onNavigate?.('Billing') }],
      );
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
  const productItems = catalogProducts.map((product) => ({
    label: product.name || 'Product',
    detail: `${product.category || 'Uncategorized'} · ${formatCurrency(getProductPrice(product))}`,
    value: product.id,
  }));

  return (
    <View className="w-full pb-8">
      <View className="mb-4 overflow-hidden rounded-2xl bg-primary-dark p-5">
        <View className="flex-row items-center">
          <View className="mr-3 h-11 w-11 items-center justify-center rounded-xl border border-white/20 bg-white/10">
            <ReceiptTextIcon color={colors.surface} size={21} />
          </View>
          <View className="min-w-0 flex-1">
            <Text className="text-[10px] font-extrabold uppercase tracking-[1.4px] text-secondary-light">
              Billing workspace
            </Text>
            <Text className="mt-1 text-xl font-black text-surface">Create a new bill</Text>
            <Text className="mt-1 text-xs text-surface/75">Enter customer and product details, then review the total.</Text>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Back to billing"
            onPress={() => {
              resetForm();
              onNavigate?.('Billing');
            }}
            className="h-10 w-10 items-center justify-center rounded-xl border border-white/20 bg-white/10"
          >
            <ArrowLeftIcon color={colors.surface} size={19} />
          </Pressable>
        </View>
      </View>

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

      <Section title="Add a product" subtitle="Choose an active catalog product for this bill." Icon={PlusIcon}>
        {catalogLoading ? (
          <View className="flex-row items-center gap-2">
            <ActivityIndicator color={colors.primary} />
            <Text className="text-xs text-muted">Loading catalog products…</Text>
          </View>
        ) : catalogError ? (
          <View>
            <Text className="text-xs text-danger">{catalogError}</Text>
            <Pressable onPress={loadCatalog} className="mt-3 self-start rounded-lg bg-primary px-4 py-2.5">
              <Text className="text-xs font-bold text-surface">Try again</Text>
            </Pressable>
          </View>
        ) : (
          <>
            <ChoiceButton
              label="Catalog product"
              value={selectedProduct?.name}
              placeholder="Choose a product"
              onPress={() => setShowProductPicker(true)}
            />
            {selectedProduct ? (
              <>
                <View className="flex-row gap-3">
                  {variants.length > 0 ? (
                    <ChoiceButton
                      label="Color"
                      value={selectedVariant?.colorName}
                      placeholder="Choose color"
                      onPress={() => setShowColorPicker(true)}
                    />
                  ) : null}
                  {availableSizes.length > 0 ? (
                    <ChoiceButton
                      label="Size"
                      value={selectedSize}
                      placeholder="Choose size"
                      disabled={availableSizes.length === 0}
                      onPress={() => setShowSizePicker(true)}
                    />
                  ) : null}
                </View>
                <View className="flex-row items-center justify-between rounded-xl bg-background px-3.5 py-3">
                  <View>
                    <Text className="text-xs font-bold text-text">{selectedProduct.category || 'Catalog item'}</Text>
                    <Text className="mt-1 text-sm font-black text-primary">{formatCurrency(productPrice)}</Text>
                  </View>
                  {selectedStock != null ? (
                    <Text className="text-xs font-semibold text-muted">{selectedStock} in stock</Text>
                  ) : null}
                </View>
                <Pressable
                  accessibilityRole="button"
                  disabled={!canAddProduct}
                  onPress={addProduct}
                  className="h-11 flex-row items-center justify-center gap-2 rounded-xl bg-primary disabled:opacity-50"
                >
                  <PlusIcon color={colors.surface} size={17} />
                  <Text className="text-sm font-bold text-surface">
                    {selectedStock != null && selectedCartQuantity >= selectedStock
                      ? 'Stock limit reached'
                      : 'Add product'}
                  </Text>
                </Pressable>
              </>
            ) : null}
          </>
        )}
      </Section>

      <Section title="Invoice items" subtitle={`${cart.length} ${cart.length === 1 ? 'item' : 'items'} added`} Icon={ReceiptTextIcon}>
        {cart.length === 0 ? (
          <Text className="py-5 text-center text-sm text-muted">Choose a catalog product to start this bill.</Text>
        ) : cart.map((product, index) => (
          <View key={`${product.product_id}-${product.color}-${product.size}-${index}`} className="rounded-xl border border-border bg-background p-3.5">
            <View className="flex-row items-start justify-between gap-3">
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
                  accessibilityLabel={`Decrease quantity for ${product.product_name}`}
                  disabled={product.quantity <= 1}
                  onPress={() => changeQuantity(index, -1)}
                  className="h-8 w-8 items-center justify-center rounded-lg border border-border bg-surface disabled:opacity-40"
                >
                  <MinusIcon color={colors.primary} size={15} />
                </Pressable>
                <Text className="min-w-5 text-center text-sm font-bold text-text">{product.quantity}</Text>
                <Pressable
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
        {saveError ? <Text className="text-sm font-semibold text-danger">{saveError}</Text> : null}
        <Pressable
          accessibilityRole="button"
          disabled={saving || !validDiscount || !validGstRate || !validCashCollected}
          onPress={saveBill}
          className="h-12 flex-row items-center justify-center gap-2 rounded-xl bg-primary disabled:opacity-50"
        >
          {saving ? <ActivityIndicator color={colors.surface} size="small" /> : <CheckIcon color={colors.surface} size={18} />}
          <Text className="text-sm font-extrabold text-surface">{saving ? 'Saving bill…' : 'Save bill'}</Text>
        </Pressable>
      </Section>

      <SelectionSheet
        visible={showCustomerPicker}
        title="Choose saved customer"
        items={customerItems}
        onClose={() => setShowCustomerPicker(false)}
        onSelect={selectCustomer}
      />
      <SelectionSheet
        visible={showProductPicker}
        title="Choose catalog product"
        items={productItems}
        search
        onClose={() => setShowProductPicker(false)}
        onSelect={selectProduct}
      />
      <SelectionSheet
        visible={showColorPicker}
        title="Choose color"
        items={availableColors}
        onClose={() => setShowColorPicker(false)}
        onSelect={(item) => {
          setSelectedColor(String(item.value));
          setSelectedSize('');
        }}
      />
      <SelectionSheet
        visible={showSizePicker}
        title="Choose size"
        items={availableSizeItems}
        onClose={() => setShowSizePicker(false)}
        onSelect={(item) => setSelectedSize(String(item.value))}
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
  );
}