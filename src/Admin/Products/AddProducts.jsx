import React, { useEffect, useMemo, useState } from 'react';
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
import Alert from '../../Components/CustomAlert';
import { launchImageLibrary } from 'react-native-image-picker';
import CheckIcon from 'lucide-react-native/icons/check';
import ChevronDownIcon from 'lucide-react-native/icons/chevron-down';
import ImagePlusIcon from 'lucide-react-native/icons/image-plus';
import PlusIcon from 'lucide-react-native/icons/plus';
import SaveIcon from 'lucide-react-native/icons/save';
import Trash2Icon from 'lucide-react-native/icons/trash-2';
import XIcon from 'lucide-react-native/icons/x';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import ImagePageHeader from '../Commencomponents/ImagePageHeader';
import { SkeletonList } from '../../Components/Skeleton';
import api from '../../api';
import { colors } from '../../theme/colors';

const SIZE_OPTIONS = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];
const DEFAULT_DETAILS = {
  Fabric: 'Cotton',
  Color: 'Black',
  Neckline: 'Round Neck',
  BottomType: 'Regular',
  material: '100% Cotton',
};
const DEFAULT_SIZE_FIT = {
  FitType: 'Regular Fit',
  ModelHeight: `5'7"`,
  ModelWears: 'Size M',
  SizeOnModel: 'M',
};
const DEFAULT_EXCHANGE_POLICY =
  'If you are not completely satisfied with your purchase, you can get an exchange by contacting customer care.';

function getOptionLabel(option) {
  if (typeof option === 'string') return option;
  return String(
    option?.name
      || option?.label
      || option?.title
      || option?.value
      || option?.gender
      || option?.discountType
      || '',
  );
}

function getOptionValue(option) {
  if (typeof option === 'string') return option;
  return option?.id
    ?? option?.value
    ?? option?.name
    ?? option?.label
    ?? option?.gender
    ?? option?.discountType
    ?? '';
}

function getProductId(product) {
  const id = product?.id ?? product?._id ?? product?.product_id;
  return id == null || id === '' ? null : String(id);
}

function getImageUrls(value) {
  if (Array.isArray(value)) {
    return value.flatMap((image) => getImageUrls(image));
  }
  if (value && typeof value === 'object') {
    return getImageUrls(
      value.url
        || value.uri
        || value.src
        || value.secure_url
        || value.image_url
        || value.image
        || value.path,
    );
  }
  if (typeof value !== 'string' || !value.trim()) return [];
  const image = value.trim();
  if (image.startsWith('[') || image.startsWith('{')) {
    try {
      return getImageUrls(JSON.parse(image));
    } catch {
      return [];
    }
  }
  return [image];
}

function Section({ title, subtitle, children }) {
  return (
    <View className="mb-4 overflow-hidden rounded-2xl border border-border bg-surface">
      <View className="border-b border-border bg-primary/5 px-4 py-4">
        <Text className="text-base font-extrabold text-text">{title}</Text>
        {!!subtitle && <Text className="mt-1 text-xs leading-5 text-muted">{subtitle}</Text>}
      </View>
      <View className="gap-4 p-4">{children}</View>
    </View>
  );
}

function Field({
  label,
  value,
  onChangeText,
  placeholder,
  keyboardType,
  multiline = false,
}) {
  return (
    <View className="flex-1">
      <Text className="mb-1.5 text-xs font-bold uppercase tracking-wider text-muted">
        {label}
      </Text>
      <TextInput
        accessibilityLabel={label}
        className={`rounded-xl border border-border bg-background px-3.5 py-3 text-sm text-text ${
          multiline ? 'min-h-24' : ''
        }`}
        keyboardType={keyboardType}
        multiline={multiline}
        onChangeText={onChangeText}
        placeholder={placeholder || label}
        placeholderTextColor={colors.muted}
        selectionColor={colors.primary}
        textAlignVertical={multiline ? 'top' : 'center'}
        value={value == null ? '' : String(value)}
      />
    </View>
  );
}

function ChoiceField({ label, value, placeholder, onPress }) {
  return (
    <View className="flex-1">
      <Text className="mb-1.5 text-xs font-bold uppercase tracking-wider text-muted">
        {label}
      </Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        className="min-h-12 flex-row items-center justify-between rounded-xl border border-border bg-background px-3.5 py-3"
        onPress={onPress}
      >
        <Text className={`flex-1 text-sm ${value ? 'text-text' : 'text-muted'}`}>
          {value || placeholder || `Select ${label.toLowerCase()}`}
        </Text>
        <ChevronDownIcon color={colors.muted} size={17} />
      </Pressable>
    </View>
  );
}

function ImagePreview({ uri, label, small = false, onRemove }) {
  return (
    <View
      className={`relative overflow-hidden rounded-xl border border-border bg-background ${
        small ? 'h-12 w-12' : 'h-16 w-16'
      }`}
    >
      <Image className="h-full w-full" resizeMode="cover" source={{ uri }} />
      <Pressable
        accessibilityLabel={label}
        accessibilityRole="button"
        className="absolute right-1 top-1 h-6 w-6 items-center justify-center rounded-full bg-danger"
        hitSlop={5}
        onPress={onRemove}
      >
        <Trash2Icon color="#FFFFFF" size={12} />
      </Pressable>
    </View>
  );
}

function OptionModal({ choice, onClose }) {
  return (
    <Modal
      animationType="slide"
      onRequestClose={onClose}
      transparent
      visible={Boolean(choice)}
    >
      <Pressable className="flex-1 justify-end bg-black/40" onPress={onClose}>
        <Pressable className="max-h-[75%] rounded-t-3xl bg-surface px-5 pb-8 pt-5" onPress={() => {}}>
          <View className="mb-4 flex-row items-center justify-between">
            <Text className="text-lg font-extrabold text-text">{choice?.title}</Text>
            <Pressable accessibilityLabel="Close options" onPress={onClose} className="p-2">
              <XIcon color={colors.muted} size={20} />
            </Pressable>
          </View>
          <ScrollView keyboardShouldPersistTaps="handled">
            {(choice?.options || []).map((option) => (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Choose ${option.label}`}
                className="flex-row items-center justify-between border-b border-border py-3.5"
                key={String(option.value)}
                onPress={() => {
                  choice.onSelect(option);
                  onClose();
                }}
              >
                <Text className="text-sm font-semibold text-text">{option.label}</Text>
                {choice.value === option.value && <CheckIcon color={colors.primary} size={18} />}
              </Pressable>
            ))}
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

function makeUploadAsset(asset, index) {
  if (!asset?.uri) return null;
  return {
    uri: asset.uri,
    type: asset.type || 'image/jpeg',
    name: asset.fileName || `dress-${Date.now()}-${index + 1}.jpg`,
  };
}

/**
 * @param {{
 *   onNavigate?: (destination: string) => void,
 *   user?: Record<string, unknown> | null,
 *   product?: Record<string, unknown> | null
 * }} props
 */
export default function AddProducts({ onNavigate, user, product = null }) {
  const insets = useSafeAreaInsets();
  const productId = getProductId(product);
  const [loadingOptions, setLoadingOptions] = useState(true);
  const [loadingProduct, setLoadingProduct] = useState(Boolean(productId));
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState('');
  const [existingProduct, setExistingProduct] = useState(null);
  const [genders, setGenders] = useState([]);
  const [discountTypes, setDiscountTypes] = useState([]);
  const [categories, setCategories] = useState([]);
  const [choice, setChoice] = useState(null);
  const [gender, setGender] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [subcategory, setSubcategory] = useState('');
  const [name, setName] = useState('');
  const [about, setAbout] = useState('');
  const [mrp, setMrp] = useState('');
  const [discountType, setDiscountType] = useState('Percentage');
  const [offer, setOffer] = useState('');
  const [sellingPriceInput, setSellingPriceInput] = useState('');
  const [platformFee, setPlatformFee] = useState('0.00');
  const [stock, setStock] = useState('');
  const [galleryImages, setGalleryImages] = useState([]);
  const [sizeChartImage, setSizeChartImage] = useState('');
  const [selectedSizes, setSelectedSizes] = useState([]);
  const [selectedColors, setSelectedColors] = useState([]);
  const [colorInput, setColorInput] = useState('');
  const [colorImages, setColorImages] = useState({});
  const [quantities, setQuantities] = useState({});
  const [details, setDetails] = useState(DEFAULT_DETAILS);
  const [sizeFit, setSizeFit] = useState(DEFAULT_SIZE_FIT);
  const [dispatchTime, setDispatchTime] = useState('Within 1–3 days');
  const [deliveryTime, setDeliveryTime] = useState('1–5 business days');
  const [exchangePolicy, setExchangePolicy] = useState(DEFAULT_EXCHANGE_POLICY);
  const [washInstructions, setWashInstructions] = useState(
    'Hand wash only, Wash inside out, Dry in shade, Low heat iron',
  );
  const [supportInfo, setSupportInfo] = useState({
    company: 'Fashion Hub & Dress Studio',
    address: '145, Park Road, Erode - 638003, TN',
    phone: '+91-9944842672',
    email: 'care@fashionhubstudio.in',
  });

  useEffect(() => {
    let active = true;
    const fetchOptions = async () => {
      try {
        const { data } = await api.get('/products/options');
        if (!active) return;
        setGenders(Array.isArray(data?.genders) ? data.genders : []);
        setDiscountTypes(Array.isArray(data?.discountTypes) ? data.discountTypes : []);
        setPlatformFee(String(data?.platformFee ?? '0.00'));
        if (!productId && Array.isArray(data?.discountTypes) && data.discountTypes.length) {
          setDiscountType(getOptionLabel(data.discountTypes[0]) || 'Percentage');
        }
      } catch (error) {
        if (active) {
          Alert.alert('Could not load product options', error?.message || 'Please try again.');
        }
      } finally {
        if (active) setLoadingOptions(false);
      }
    };
    fetchOptions();
    return () => {
      active = false;
    };
  }, [productId]);

  useEffect(() => {
    let active = true;
    const fetchCategories = async () => {
      setCategories([]);
      if (!productId) {
        setCategoryId('');
        setSubcategory('');
      }
      if (!gender) return;
      try {
        const { data } = await api.get('/products/categories', { params: { gender } });
        if (!active) return;
        const rows = Array.isArray(data) ? data : [];
        setCategories(rows);
        if (productId) {
          const currentCategory = product?.categoryId
            ?? product?.category_id
            ?? product?.category?.id
            ?? product?.category;
          if (currentCategory) {
            const matchingCategory = rows.find((category) => (
              String(category.id) === String(currentCategory)
              || category.cname === currentCategory
            ));
            if (matchingCategory) setCategoryId(String(matchingCategory.id));
          }
          return;
        }
        const shirts = rows.find((category) => category?.cname === 'Shirts');
        if (shirts) {
          setCategoryId(String(shirts.id));
          const subs = Array.isArray(shirts.subcategories) ? shirts.subcategories : [];
          const casual = subs.find((sub) => getOptionLabel(sub) === 'Casual');
          if (casual) setSubcategory(String(getOptionValue(casual)));
        }
      } catch (error) {
        if (active) Alert.alert('Could not load categories', error?.message || 'Please try again.');
      }
    };
    fetchCategories();
    return () => {
      active = false;
    };
  }, [gender, product, productId]);

  useEffect(() => {
    if (!productId || !product) return undefined;
    let active = true;
    setLoadingProduct(true);

    const applyProduct = (data) => {
      const source = data && typeof data === 'object' ? data : product;
      setExistingProduct(source);
      const sourceDescription = source.description && typeof source.description === 'object'
        ? source.description
        : {};
      const variants = Array.isArray(source.variants) ? source.variants : [];
      const hydratedColors = Array.isArray(source.selectedColors)
        ? source.selectedColors
        : variants.map((variant) => variant?.color || variant?.colorName).filter(Boolean);
      const hydratedSizes = Array.isArray(source.selectedSizes)
        ? source.selectedSizes
        : [...new Set(variants.flatMap((variant) => (
          Array.isArray(variant?.sizes) ? variant.sizes : []
        )))];
      const nextQuantities = {};
      if (source.quantities && typeof source.quantities === 'object') {
        const values = Object.values(source.quantities);
        const firstValue = values[0];
        const isNested = firstValue && typeof firstValue === 'object' && !Array.isArray(firstValue);
        if (isNested) {
          Object.entries(source.quantities).forEach(([color, sizeQuantities]) => {
            Object.entries(sizeQuantities).forEach(([size, quantity]) => {
              nextQuantities[`${size}-${color}`] = quantity;
            });
          });
        } else {
          Object.assign(nextQuantities, source.quantities);
        }
      } else {
        variants.forEach((variant) => {
          const color = variant?.color || variant?.colorName;
          const stockBySize = variant?.sizesStock || {};
          Object.entries(stockBySize).forEach(([size, quantity]) => {
            nextQuantities[`${size}-${color}`] = quantity;
          });
        });
      }

      const nextColorImages = {};
      if (source.colorImages && typeof source.colorImages === 'object' && !Array.isArray(source.colorImages)) {
        Object.entries(source.colorImages).forEach(([color, images]) => {
          const urls = getImageUrls(images);
          if (urls.length) nextColorImages[color] = urls;
        });
      } else {
        variants.forEach((variant) => {
          const color = variant?.color || variant?.colorName;
          const urls = getImageUrls(variant?.images);
          if (color && urls.length) nextColorImages[color] = urls;
        });
      }

      const currentMrp = Number(source.mrp) || 0;
      const currentPrice = Number(
        source.sellingPrice
          ?? source.final_selling_price
          ?? source.finalPrice
          ?? source.final_price
          ?? source.offer_price,
      ) || currentMrp;
      const currentDiscountType = source.discountType || source.offer_type || 'Percentage';
      const currentOffer = source.offer != null
        ? Number(source.offer)
        : String(currentDiscountType).toLowerCase() === 'fixed amount'
          ? Math.max(0, currentMrp - currentPrice)
          : currentMrp > 0
            ? Math.max(0, (currentMrp - currentPrice) / currentMrp * 100)
            : 0;
      const existingImages = getImageUrls(
        source.images
          || source.product_images
          || source.image_url
          || source.image
          || source.photos,
      );

      setName(source.name || '');
      setAbout(sourceDescription.about || '');
      setGender(source.gender || '');
      setCategoryId(String(
        source.categoryId
          ?? source.category_id
          ?? source.category?.id
          ?? '',
      ));
      setSubcategory(String(getOptionValue(source.subcategory) || ''));
      setMrp(String(source.mrp ?? ''));
      setDiscountType(String(currentDiscountType));
      setOffer(Number.isFinite(currentOffer) ? String(currentOffer) : '');
      setSellingPriceInput(
        Number.isFinite(currentPrice) ? String(currentPrice) : '',
      );
      setStock(String(source.stock ?? source.total_quantity ?? source.total_stock ?? ''));
      setGalleryImages(existingImages);
      setSizeChartImage(source.sizeImg || source.size_img || '');
      setSelectedSizes(hydratedSizes);
      setSelectedColors(hydratedColors);
      setQuantities(nextQuantities);
      setColorImages(nextColorImages);
      setDetails({
        ...DEFAULT_DETAILS,
        ...(sourceDescription.product_details || {}),
      });
      setSizeFit({
        ...DEFAULT_SIZE_FIT,
        ...(sourceDescription.size_fit || {}),
      });
      setDispatchTime(source.dispatchTime || 'Within 1–3 days');
      setDeliveryTime(source.deliveryTime || '1–5 business days');
      setExchangePolicy(source.exchangePolicy || DEFAULT_EXCHANGE_POLICY);
      setWashInstructions(Array.isArray(source.washInstructions)
        ? source.washInstructions.join(', ')
        : 'Hand wash only, Wash inside out, Dry in shade, Low heat iron');
      setSupportInfo((current) => ({ ...current, ...(source.supportInfo || {}) }));
    };

    const loadProduct = async () => {
      try {
        const { data } = await api.get(`/products/${productId}`);
        if (active) applyProduct(data?.product || data || product);
      } catch (error) {
        if (active) {
          applyProduct(product);
          Alert.alert(
            'Could not refresh product details',
            error?.message || 'Using the available product details; check before saving.',
          );
        }
      } finally {
        if (active) setLoadingProduct(false);
      }
    };

    loadProduct();
    return () => {
      active = false;
    };
  }, [product, productId]);

  const selectedCategory = categories.find((category) => String(category.id) === categoryId);
  const subcategories = Array.isArray(selectedCategory?.subcategories)
    ? selectedCategory.subcategories
    : [];
  const mrpValue = Number(mrp) || 0;
  const offerValue = offer.trim() === '' ? 0 : Number(offer);
  const offerForCalculation = Number.isFinite(offerValue) ? offerValue : 0;
  const isFixedOffer = discountType.toLowerCase() === 'fixed amount';
  const discountAmount = isFixedOffer
    ? Math.min(mrpValue, Math.max(0, offerForCalculation))
    : mrpValue * Math.min(100, Math.max(0, offerForCalculation)) / 100;
  const calculatedSellingPrice = Math.max(0, mrpValue - discountAmount);
  const enteredSellingPrice = Number(sellingPriceInput);
  const sellingPrice = sellingPriceInput.trim() !== ''
    && Number.isFinite(enteredSellingPrice)
    ? Math.min(mrpValue, Math.max(0, enteredSellingPrice))
    : calculatedSellingPrice;
  const feePercent = Number(platformFee) || 0;
  const total = sellingPrice + sellingPrice * feePercent / 100;
  const sizeOptions = useMemo(
    () => SIZE_OPTIONS.map((size) => ({ label: size, value: size })),
    [],
  );

  const openChoice = (title, options, value, onSelect) => {
    if (!options.length) {
      Alert.alert('No options available', `There are no ${title.toLowerCase()} to select.`);
      return;
    }
    setChoice({ title, options, value, onSelect });
  };

  const updateOfferFromSellingPrice = (value, type = discountType, mrpAmount = mrpValue) => {
    const parsedValue = Number(value);
    if (value === '' || !Number.isFinite(parsedValue) || mrpAmount <= 0) {
      setOffer('');
      return;
    }

    const price = Math.min(mrpAmount, Math.max(0, parsedValue));
    const discount = Math.max(0, mrpAmount - price);
    const nextOffer = type.toLowerCase() === 'fixed amount'
      ? discount
      : discount / mrpAmount * 100;
    setOffer(String(Number(nextOffer.toFixed(2))));
  };

  const handleSellingPriceChange = (value) => {
    setSellingPriceInput(value);
    updateOfferFromSellingPrice(value);
  };

  const handleMrpChange = (value) => {
    setMrp(value);
    if (sellingPriceInput.trim() === '') {
      setSellingPriceInput(value);
      return;
    }
    updateOfferFromSellingPrice(sellingPriceInput, discountType, Number(value));
  };

  const handleOfferChange = (value) => {
    setOffer(value);
    const parsedValue = value.trim() === '' ? 0 : Number(value);
    const offerAmount = Number.isFinite(parsedValue) ? parsedValue : 0;
    const nextDiscount = isFixedOffer
      ? Math.min(mrpValue, Math.max(0, offerAmount))
      : mrpValue * Math.min(100, Math.max(0, offerAmount)) / 100;
    setSellingPriceInput(
      value.trim() === '' ? '' : String(Math.max(0, mrpValue - nextDiscount)),
    );
  };

  const handleDiscountTypeChange = (type) => {
    setDiscountType(type);
    updateOfferFromSellingPrice(
      sellingPriceInput.trim() === '' ? String(sellingPrice) : sellingPriceInput,
      type,
    );
  };

  const uploadAssets = async (assets, endpoint, fieldName, multiple = true) => {
    const validAssets = assets.map(makeUploadAsset).filter(Boolean);
    if (!validAssets.length) throw new Error('The selected image could not be read.');
    const formData = new FormData();
    validAssets.forEach((asset) => formData.append(fieldName, asset));
    const { data } = await api.post(endpoint, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    if (multiple && (!Array.isArray(data?.urls) || !data.urls.length)) {
      throw new Error('The server did not return valid image URLs.');
    }
    return multiple ? data.urls : data?.url;
  };

  const selectGalleryImages = async () => {
    try {
      const result = await launchImageLibrary({
        mediaType: 'photo',
        selectionLimit: 5,
        quality: 0.8,
        maxWidth: 1400,
        maxHeight: 1400,
      });
      if (result.didCancel) return;
      if (result.errorCode) throw new Error(result.errorMessage || 'Could not open your photos.');
      const assets = result.assets || [];
      if (assets.length !== 5) {
        Alert.alert('Select five images', 'Please select exactly five product images.');
        return;
      }
      setUploading('gallery');
      const urls = await uploadAssets(assets, '/products/images', 'images');
      if (urls.length !== 5) throw new Error('The server did not return five image URLs.');
      setGalleryImages(urls);
    } catch (error) {
      Alert.alert('Image upload failed', error?.message || 'Please try again.');
    } finally {
      setUploading('');
    }
  };

  const selectColorImages = async (color) => {
    const existing = colorImages[color] || [];
    try {
      const result = await launchImageLibrary({
        mediaType: 'photo',
        selectionLimit: Math.max(1, 10 - existing.length),
        quality: 0.8,
        maxWidth: 1400,
        maxHeight: 1400,
      });
      if (result.didCancel) return;
      if (result.errorCode) throw new Error(result.errorMessage || 'Could not open your photos.');
      if (!result.assets?.length) return;
      if (existing.length + result.assets.length > 10) {
        Alert.alert('Image limit reached', 'You can upload up to ten images per color.');
        return;
      }
      setUploading(`color-${color}`);
      const urls = await uploadAssets(result.assets, '/products/variant-images', 'images');
      setColorImages((current) => ({ ...current, [color]: [...(current[color] || []), ...urls] }));
    } catch (error) {
      Alert.alert('Color image upload failed', error?.message || 'Please try again.');
    } finally {
      setUploading('');
    }
  };

  const selectSizeChart = async () => {
    try {
      const result = await launchImageLibrary({
        mediaType: 'photo',
        selectionLimit: 1,
        quality: 0.8,
        maxWidth: 1920,
        maxHeight: 1920,
      });
      if (result.didCancel) return;
      if (result.errorCode) throw new Error(result.errorMessage || 'Could not open your photos.');
      const asset = result.assets?.[0];
      if (!asset) return;
      setUploading('size-chart');
      const url = await uploadAssets([asset], '/products/image', 'image', false);
      if (typeof url !== 'string' || !url) throw new Error('The server did not return an image URL.');
      setSizeChartImage(url);
    } catch (error) {
      Alert.alert('Size chart upload failed', error?.message || 'Please try again.');
    } finally {
      setUploading('');
    }
  };

  const addColor = () => {
    const color = colorInput.trim();
    if (!color) return;
    if (selectedColors.some((entry) => entry.toLowerCase() === color.toLowerCase())) {
      setColorInput('');
      return;
    }
    setSelectedColors((current) => [...current, color]);
    setColorInput('');
  };

  const removeColor = (color) => {
    setSelectedColors((current) => current.filter((entry) => entry !== color));
    setColorImages((current) => {
      const next = { ...current };
      delete next[color];
      return next;
    });
    setQuantities((current) => {
      const next = { ...current };
      Object.keys(next).forEach((key) => {
        if (key.endsWith(`-${color}`)) delete next[key];
      });
      return next;
    });
  };

  const removeColorImage = (color, imageIndex) => {
    setColorImages((current) => {
      const next = { ...current };
      const remainingImages = (next[color] || []).filter((_, index) => index !== imageIndex);
      if (remainingImages.length) next[color] = remainingImages;
      else delete next[color];
      return next;
    });
  };

  const toggleSize = (size) => {
    setSelectedSizes((current) => current.includes(size)
      ? current.filter((entry) => entry !== size)
      : [...current, size]);
    setQuantities((current) => {
      const next = { ...current };
      if (selectedSizes.includes(size)) {
        Object.keys(next).forEach((key) => {
          if (key.startsWith(`${size}-`)) delete next[key];
        });
      }
      return next;
    });
  };

  const changeQuantity = (size, color, value) => {
    const key = `${size}-${color}`;
    const quantity = value === '' ? '' : Math.max(0, Number(value) || 0);
    setQuantities((current) => ({ ...current, [key]: quantity }));
  };

  const saveProduct = async () => {
    const cleanName = name.trim();
    if (!cleanName) return Alert.alert('Dress name required', 'Enter a name for this product.');
    if (!gender) return Alert.alert('Gender required', 'Select a gender.');
    if (!categoryId) return Alert.alert('Category required', 'Select a category.');
    if (subcategories.length && !subcategory) {
      return Alert.alert('Subcategory required', 'Select a subcategory.');
    }
    if (!Number.isFinite(mrpValue) || mrpValue <= 0) {
      return Alert.alert('Invalid MRP', 'Retailer MRP must be greater than zero.');
    }
    if (
      !Number.isFinite(offerValue)
      || offerValue < 0
      || (isFixedOffer ? offerValue > mrpValue : offerValue > 100)
    ) {
      return Alert.alert(
        'Invalid offer',
        isFixedOffer ? 'Offer amount must be between zero and MRP.' : 'Offer must be between zero and 100%.',
      );
    }
    const hasVariantStock = selectedSizes.length > 0 && selectedColors.length > 0;
    const enteredStock = Number(stock);
    if (
      (!hasVariantStock && stock.trim() !== ''
        && (!Number.isSafeInteger(enteredStock) || enteredStock < 0))
      || (hasVariantStock && Object.values(quantities).some((quantity) => (
        quantity !== ''
          && (!Number.isSafeInteger(Number(quantity)) || Number(quantity) < 0)
      )))
    ) {
      return Alert.alert('Invalid stock', 'Stock quantities must be whole numbers of zero or more.');
    }
    const variantImages = selectedColors.flatMap((color) => colorImages[color] || []);
    const images = galleryImages.length ? galleryImages : variantImages.slice(0, 5);
    if (!images.length) {
      return Alert.alert('Product images required', 'Upload five product images or add color images first.');
    }

    setSaving(true);
    try {
      const categoryName = selectedCategory?.cname || '';
      const variants = selectedColors.map((color) => ({
        color,
        colorName: color,
        images: colorImages[color] || [],
        sizes: selectedSizes,
        sizesStock: Object.fromEntries(selectedSizes.map((size) => {
          const quantity = Number(quantities[`${size}-${color}`] || 0);
          return [size, Number.isSafeInteger(quantity) && quantity >= 0 ? quantity : 0];
        })),
      }));
      const variantStock = Object.values(quantities).reduce(
        (sum, quantity) => sum + (Number(quantity) || 0),
        0,
      );
      const totalStock = hasVariantStock
        ? variantStock
        : stock.trim() === '' ? 0 : enteredStock;
      const productPayload = {
        ...(productId && existingProduct ? existingProduct : {}),
        name: cleanName,
        gender,
        stock: totalStock,
        total_quantity: totalStock,
        total_stock: totalStock,
        discountType,
        offer: offerValue,
        offer_type: discountType,
        offer_price: sellingPrice,
        category: categoryName,
        categoryId,
        subcategory,
        images,
        rating: 0,
        description: {
          about: about.trim(),
          product_details: details,
          size_fit: sizeFit,
        },
        selectedSizes,
        selectedColors,
        quantities,
        colorImages,
        variants,
        dispatchTime: dispatchTime.trim(),
        deliveryTime: deliveryTime.trim(),
        exchangePolicy: exchangePolicy.trim(),
        washInstructions: washInstructions.split(',').map((item) => item.trim()).filter(Boolean),
        supportInfo,
        productadminId: user?.user_id || null,
        mrp: mrpValue,
        sellingPrice,
        final_selling_price: sellingPrice,
        finalPrice: sellingPrice,
        discount: mrpValue > 0 ? discountAmount / mrpValue * 100 : 0,
        fixed_discount_amount: isFixedOffer ? offerValue : 0,
        platformFee: feePercent,
        total,
        sizeImg: sizeChartImage,
        ...(!productId ? { isVisiable: false } : {}),
      };
      if (productId) await api.put(`/products/${productId}`, productPayload);
      else await api.post('/products', productPayload);
      Alert.alert(
        productId ? 'Product updated' : 'Product added',
        `${cleanName} has been ${productId ? 'updated' : 'added'} successfully.`,
        [
        { text: 'Continue', onPress: () => onNavigate?.('Products') },
        ],
      );
    } catch (error) {
      Alert.alert('Could not save product', error?.message || 'Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const genderOptions = genders.map((option) => ({
    label: getOptionLabel(option),
    value: String(getOptionValue(option)),
  }));
  const categoryOptions = categories.map((category) => ({
    label: String(category?.cname || ''),
    value: String(category?.id ?? ''),
  })).filter((option) => option.label && option.value);
  const subcategoryOptions = subcategories.map((option) => ({
    label: getOptionLabel(option),
    value: String(getOptionValue(option)),
  })).filter((option) => option.label && option.value);
  const discountOptions = (discountTypes.length ? discountTypes : ['Percentage', 'Fixed Amount'])
    .map((option) => ({ label: getOptionLabel(option), value: getOptionLabel(option) }));

  const isSaveDisabled = saving || loadingOptions || loadingProduct;

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      className="flex-1"
    >
      <View className="flex-1 w-full">
      <ImagePageHeader
        title={productId ? 'Edit Product' : 'Add Product'}
        subtitle={productId ? 'Update your product listing.' : 'Create a complete dress listing.'}
        backLabel="Back to products"
        onBack={() => onNavigate?.('Products')}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Save product"
          className={`min-h-10 shrink-0 flex-row items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 active:opacity-80 ${
            isSaveDisabled ? 'bg-muted/60' : 'bg-primary'
          }`}
          disabled={isSaveDisabled}
          onPress={saveProduct}
        >
          {saving ? (
            <ActivityIndicator color="#FFFFFF" size="small" />
          ) : (
            <SaveIcon color="#FFFFFF" size={16} />
          )}
          <Text className="text-xs font-bold text-white">
            {saving
              ? (productId ? 'Updating…' : 'Saving…')
              : (productId ? 'Update' : 'Save')}
          </Text>
        </Pressable>
      </ImagePageHeader>

      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View className="w-full max-w-[1080px] self-center px-4">
      {loadingOptions || loadingProduct ? (
        <SkeletonList variant="compact" count={5} />
      ) : (
        <>
          <Section title="Product information" subtitle="Add the details customers will see first.">
            <Field label="Product name" value={name} onChangeText={setName} placeholder="e.g. Cotton floral kurti" />
            <Field label="Description" value={about} onChangeText={setAbout} multiline placeholder="Describe the style, fabric and feel." />
            <View className="gap-4">
              <ChoiceField
                label="Gender"
                value={gender}
                onPress={() => openChoice('Choose gender', genderOptions, gender, (option) => {
                  setGender(option.value);
                  setCategoryId('');
                  setSubcategory('');
                })}
              />
              <ChoiceField
                label="Category"
                value={selectedCategory?.cname || ''}
                placeholder={gender ? 'Select category' : 'Select gender first'}
                onPress={() => openChoice('Choose category', categoryOptions, categoryId, (option) => {
                  setCategoryId(option.value);
                  setSubcategory('');
                })}
              />
              {subcategories.length > 0 && (
                <ChoiceField
                  label="Subcategory"
                  value={subcategoryOptions.find((option) => option.value === subcategory)?.label || ''}
                  onPress={() => openChoice('Choose subcategory', subcategoryOptions, subcategory, (option) => setSubcategory(option.value))}
                />
              )}
            </View>
          </Section>

          <Section title="Product photos" subtitle="Choose five main product photos. Photos are resized before upload.">
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Choose five product photos"
              className="min-h-14 flex-row items-center justify-center rounded-xl border border-dashed border-primary/40 bg-primary/5 px-4 py-4"
              disabled={Boolean(uploading)}
              onPress={selectGalleryImages}
            >
              {uploading === 'gallery' ? (
                <ActivityIndicator color={colors.primary} />
              ) : (
                <>
                  <ImagePlusIcon color={colors.primary} size={19} />
                  <Text className="ml-2 text-sm font-bold text-primary">
                    {galleryImages.length ? 'Replace product photos' : 'Choose five product photos'}
                  </Text>
                </>
              )}
            </Pressable>
            {!!galleryImages.length && (
              <View className="flex-row flex-wrap gap-2">
                {galleryImages.map((uri, index) => (
                  <ImagePreview
                    key={`${uri}-${index}`}
                    uri={uri}
                    label={`Remove product photo ${index + 1}`}
                    onRemove={() => setGalleryImages((current) => (
                      current.filter((_, currentIndex) => currentIndex !== index)
                    ))}
                  />
                ))}
              </View>
            )}
            <Pressable
              accessibilityRole="button"
              className="flex-row items-center justify-center rounded-xl border border-border px-4 py-3"
              disabled={Boolean(uploading)}
              onPress={selectSizeChart}
            >
              {uploading === 'size-chart' ? (
                <ActivityIndicator color={colors.primary} />
              ) : (
                <>
                  <ImagePlusIcon color={colors.secondary} size={17} />
                  <Text className="ml-2 text-sm font-semibold text-text">
                    {sizeChartImage ? 'Replace size chart' : 'Add size chart (optional)'}
                  </Text>
                </>
              )}
            </Pressable>
            {!!sizeChartImage && (
              <View className="flex-row items-center gap-3">
                <ImagePreview
                  uri={sizeChartImage}
                  label="Remove size chart"
                  onRemove={() => setSizeChartImage('')}
                />
                <Text className="text-xs font-semibold text-muted">Size chart preview</Text>
              </View>
            )}
          </Section>

          <Section title="Pricing and offer" subtitle="The final selling price is calculated automatically.">
            <View className="gap-4">
              <Field label="Retailer MRP (₹)" value={mrp} onChangeText={handleMrpChange} keyboardType="decimal-pad" placeholder="0.00" />
              <ChoiceField
                label="Offer type"
                value={discountType}
                onPress={() => openChoice('Choose offer type', discountOptions, discountType, (option) => handleDiscountTypeChange(option.value))}
              />
              <Field
                label={isFixedOffer ? 'Offer amount (₹)' : 'Discount (%)'}
                value={offer}
                onChangeText={handleOfferChange}
                keyboardType="decimal-pad"
                placeholder="0"
              />
              <View className="rounded-xl bg-primary/5 p-4">
                <Field
                  label="Selling price (₹)"
                  value={sellingPriceInput}
                  onChangeText={handleSellingPriceChange}
                  keyboardType="decimal-pad"
                  placeholder="0.00"
                />
                <Text className="mt-1 text-xs text-muted">
                  Platform fee: {feePercent}% · Customer total: ₹{total.toFixed(2)}
                </Text>
              </View>
            </View>
          </Section>

          <Section title="Sizes, colors and stock" subtitle="Set available variants and quantities.">
            <Text className="text-xs font-bold uppercase tracking-wider text-muted">Available sizes</Text>
            <View className="flex-row flex-wrap gap-2">
              {sizeOptions.map((option) => {
                const active = selectedSizes.includes(option.value);
                return (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    className={`rounded-lg border px-4 py-2.5 ${
                      active ? 'border-primary bg-primary' : 'border-border bg-background'
                    }`}
                    key={option.value}
                    onPress={() => toggleSize(option.value)}
                  >
                    <Text className={`text-xs font-bold ${active ? 'text-white' : 'text-text'}`}>
                      {option.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            <View>
              <Text className="mb-1.5 text-xs font-bold uppercase tracking-wider text-muted">Colors</Text>
              <View className="flex-row gap-2">
                <TextInput
                  className="min-h-12 flex-1 rounded-xl border border-border bg-background px-3.5 py-3 text-sm text-text"
                  onChangeText={setColorInput}
                  onSubmitEditing={addColor}
                  placeholder="Type a color name"
                  placeholderTextColor={colors.muted}
                  returnKeyType="done"
                  value={colorInput}
                />
                <Pressable
                  accessibilityLabel="Add color"
                  className="h-12 w-12 items-center justify-center rounded-xl bg-primary"
                  onPress={addColor}
                >
                  <PlusIcon color="#FFFFFF" size={20} />
                </Pressable>
              </View>
              {!!selectedColors.length && (
                <View className="mt-3 gap-3">
                  {selectedColors.map((color) => (
                    <View className="rounded-xl border border-border p-3" key={color}>
                      <View className="flex-row items-center justify-between">
                        <Text className="font-bold text-text">{color}</Text>
                        <Pressable accessibilityLabel={`Remove ${color}`} onPress={() => removeColor(color)}>
                          <XIcon color={colors.danger} size={17} />
                        </Pressable>
                      </View>
                      <Pressable
                        accessibilityRole="button"
                        className="mt-2 flex-row items-center"
                        disabled={Boolean(uploading)}
                        onPress={() => selectColorImages(color)}
                      >
                        {uploading === `color-${color}` ? (
                          <ActivityIndicator color={colors.primary} size="small" />
                        ) : (
                          <>
                            <ImagePlusIcon color={colors.secondary} size={16} />
                            <Text className="ml-2 text-xs font-semibold text-secondary">
                              Add color photos ({(colorImages[color] || []).length}/10)
                            </Text>
                          </>
                        )}
                      </Pressable>
                      {!!colorImages[color]?.length && (
                        <View className="mt-2 flex-row flex-wrap gap-2">
                          {colorImages[color].map((uri, index) => (
                            <ImagePreview
                              key={`${uri}-${index}`}
                              uri={uri}
                              small
                              label={`Remove ${color} photo ${index + 1}`}
                              onRemove={() => removeColorImage(color, index)}
                            />
                          ))}
                        </View>
                      )}
                    </View>
                  ))}
                </View>
              )}
            </View>
            {selectedSizes.length > 0 && selectedColors.length > 0 ? (
              <View className="gap-3">
                <Text className="text-xs font-bold uppercase tracking-wider text-muted">Quantity by variant</Text>
                {selectedColors.map((color) => (
                  <View className="rounded-xl border border-border p-3" key={color}>
                    <Text className="mb-2 text-sm font-bold text-text">{color}</Text>
                    <View className="flex-row flex-wrap gap-2">
                      {selectedSizes.map((size) => (
                        <View className="w-[30%]" key={`${color}-${size}`}>
                          <Text className="mb-1 text-[10px] font-semibold text-muted">{size}</Text>
                          <TextInput
                            className="rounded-lg border border-border bg-background px-2 py-2 text-sm text-text"
                            keyboardType="number-pad"
                            onChangeText={(value) => changeQuantity(size, color, value)}
                            placeholder="0"
                            placeholderTextColor={colors.muted}
                            value={String(quantities[`${size}-${color}`] ?? '')}
                          />
                        </View>
                      ))}
                    </View>
                  </View>
                ))}
              </View>
            ) : (
              <Field label="Available stock" value={stock} onChangeText={setStock} keyboardType="number-pad" placeholder="0" />
            )}
          </Section>

          <Section title="Dress details and fit">
            <Field label="Fabric" value={details.Fabric} onChangeText={(value) => setDetails((current) => ({ ...current, Fabric: value }))} />
            <Field label="Primary color" value={details.Color} onChangeText={(value) => setDetails((current) => ({ ...current, Color: value }))} />
            <Field label="Neckline" value={details.Neckline} onChangeText={(value) => setDetails((current) => ({ ...current, Neckline: value }))} />
            <Field label="Bottom / cut type" value={details.BottomType} onChangeText={(value) => setDetails((current) => ({ ...current, BottomType: value }))} />
            <Field label="Material composition" value={details.material} onChangeText={(value) => setDetails((current) => ({ ...current, material: value }))} />
            <Field label="Fit type" value={sizeFit.FitType} onChangeText={(value) => setSizeFit((current) => ({ ...current, FitType: value }))} />
            <View className="gap-4">
              <Field label="Model height" value={sizeFit.ModelHeight} onChangeText={(value) => setSizeFit((current) => ({ ...current, ModelHeight: value }))} />
              <Field label="Model wears" value={sizeFit.ModelWears} onChangeText={(value) => setSizeFit((current) => ({ ...current, ModelWears: value }))} />
              <Field label="Size on model" value={sizeFit.SizeOnModel} onChangeText={(value) => setSizeFit((current) => ({ ...current, SizeOnModel: value }))} />
            </View>
          </Section>

          <Section title="Delivery and care">
            <Field label="Dispatch time" value={dispatchTime} onChangeText={setDispatchTime} />
            <Field label="Delivery time" value={deliveryTime} onChangeText={setDeliveryTime} />
            <Field label="Exchange policy" value={exchangePolicy} onChangeText={setExchangePolicy} multiline />
            <Field label="Wash instructions (comma separated)" value={washInstructions} onChangeText={setWashInstructions} multiline />
          </Section>

          <Section title="Customer support details">
            <Field label="Company" value={supportInfo.company} onChangeText={(value) => setSupportInfo((current) => ({ ...current, company: value }))} />
            <Field label="Address" value={supportInfo.address} onChangeText={(value) => setSupportInfo((current) => ({ ...current, address: value }))} multiline />
            <View className="gap-4">
              <Field label="Phone" value={supportInfo.phone} onChangeText={(value) => setSupportInfo((current) => ({ ...current, phone: value }))} keyboardType="phone-pad" />
              <Field label="Email" value={supportInfo.email} onChangeText={(value) => setSupportInfo((current) => ({ ...current, email: value }))} keyboardType="email-address" />
            </View>
          </Section>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Save product"
            className={`mb-4 min-h-14 flex-row items-center justify-center rounded-xl ${
              saving || loadingProduct ? 'bg-muted' : 'bg-primary'
            }`}
            disabled={saving || loadingProduct}
            onPress={saveProduct}
          >
            {saving ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <>
                <SaveIcon color="#FFFFFF" size={18} />
                <Text className="ml-2 text-sm font-extrabold text-white">
                  {productId ? 'Update product' : 'Save product'}
                </Text>
              </>
            )}
          </Pressable>
        </>
      )}
        </View>
      </ScrollView>
      <OptionModal choice={choice} onClose={() => setChoice(null)} />
      </View>
    </KeyboardAvoidingView>
  );
}