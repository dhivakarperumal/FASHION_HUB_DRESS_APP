import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Animated,
  Easing,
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
import { launchImageLibrary } from 'react-native-image-picker';
import AlertCircleIcon from 'lucide-react-native/icons/circle-alert';
import ArrowLeftIcon from 'lucide-react-native/icons/arrow-left';
import BoxIcon from 'lucide-react-native/icons/box';
import CheckCircle2Icon from 'lucide-react-native/icons/circle-check';
import EditIcon from 'lucide-react-native/icons/square-pen';
import PlusIcon from 'lucide-react-native/icons/plus';
import RefreshIcon from 'lucide-react-native/icons/refresh-cw';
import SearchIcon from 'lucide-react-native/icons/search';
import TrashIcon from 'lucide-react-native/icons/trash-2';
import UploadIcon from 'lucide-react-native/icons/upload-cloud';
import XIcon from 'lucide-react-native/icons/x';
import api, { API_BASE_URL } from '../../api';
import { colors } from '../../theme/colors';

function resolveImageUrl(image) {
  if (!image || typeof image !== 'string') return '';
  if (/^https?:\/\//i.test(image) || image.startsWith('data:')) return image;
  const origin = API_BASE_URL.replace(/\/api\/?$/i, '');
  return `${origin}${image.startsWith('/') ? image : `/${image}`}`;
}

function getCategoryImage(category) {
  let images = category?.images;
  if (typeof images === 'string') {
    try {
      const parsed = JSON.parse(images);
      images = Array.isArray(parsed) ? parsed : [images];
    } catch {
      images = [images];
    }
  }
  const image = Array.isArray(images) ? images[0] : images;
  if (typeof image === 'string') return resolveImageUrl(image);
  if (image?.url) return resolveImageUrl(image.url);
  return '';
}

function getSubcategories(category) {
  const subcategories = Array.isArray(category?.subcategory)
    ? category.subcategory
    : category?.subcategories;
  if (!Array.isArray(subcategories)) return [];
  return subcategories
    .map((item) => (typeof item === 'string' ? item : item?.name))
    .filter(Boolean);
}

export default function Categery({ onNavigate, onBack }) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [modalVisible, setModalVisible] = useState(false);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ catId: '', name: '', description: '' });
  const [subcategories, setSubcategories] = useState([]);
  const [subInput, setSubInput] = useState('');
  const [existingImages, setExistingImages] = useState([]);
  const [selectedImages, setSelectedImages] = useState([]);
  const pulse = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration: 1200,
          easing: Easing.out(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0,
          duration: 0,
          useNativeDriver: true,
        }),
      ]),
    );
    animation.start();
    return () => animation.stop();
  }, [pulse]);

  const loadCategories = useCallback(async () => {
    setLoading(true);
    try {
      const response = await api.get('/categories/manage');
      const rows = Array.isArray(response.data)
        ? response.data
        : response.data?.categories || response.data?.data || [];
      setCategories(rows);
    } catch (error) {
      Alert.alert('Could not load categories', error?.message || 'Please try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  const filteredCategories = useMemo(() => categories.filter((category) => {
    const name = String(category.name || '').toLowerCase();
    const catId = String(category.catId || '').toLowerCase();
    const matchesSearch = name.includes(search.toLowerCase()) || catId.includes(search.toLowerCase());
    const status = category.status || 'Active';
    return matchesSearch && (statusFilter === 'All' || status === statusFilter);
  }), [categories, search, statusFilter]);

  const activeCount = categories.filter((category) => (category.status || 'Active') === 'Active').length;
  const inactiveCount = categories.filter((category) => category.status === 'Inactive').length;

  const resetForm = () => {
    setForm({ catId: '', name: '', description: '' });
    setSubcategories([]);
    setSubInput('');
    setExistingImages([]);
    setSelectedImages([]);
    setEditing(false);
  };

  const openAdd = () => {
    resetForm();
    setModalVisible(true);
  };

  const openEdit = (category) => {
    setForm({
      catId: category.catId || '',
      name: category.name || '',
      description: category.description || '',
    });
    setSubcategories(getSubcategories(category));
    setSubInput('');
    let images = category.images;
    if (typeof images === 'string') {
      try {
        const parsed = JSON.parse(images);
        images = Array.isArray(parsed) ? parsed : [images];
      } catch {
        images = [images];
      }
    }
    setExistingImages(Array.isArray(images) ? images : []);
    setSelectedImages([]);
    setEditing(true);
    setModalVisible(true);
  };

  const addSubcategory = () => {
    const value = subInput.trim();
    if (value && !subcategories.includes(value)) {
      setSubcategories((current) => [...current, value]);
    }
    setSubInput('');
  };

  const pickImages = async () => {
    const remaining = 20 - existingImages.length - selectedImages.length;
    if (remaining <= 0) return;
    const result = await launchImageLibrary({
      mediaType: 'photo',
      selectionLimit: remaining,
      quality: 0.8,
    });
    if (result.didCancel) return;
    if (result.errorCode) {
      Alert.alert('Could not open photos', result.errorMessage || 'Please try again.');
      return;
    }
    setSelectedImages((current) => [
      ...current,
      ...(result.assets || []),
    ].slice(0, remaining));
  };

  const saveCategory = async () => {
    if (!form.name.trim()) {
      Alert.alert('Category name required', 'Enter a dress category name.');
      return;
    }
    const categoryData = new FormData();
    categoryData.append('name', form.name.trim());
    categoryData.append('description', form.description.trim());
    categoryData.append('subcategory', JSON.stringify(subcategories));
    categoryData.append('images', JSON.stringify(existingImages));
    selectedImages.forEach((asset, index) => {
      categoryData.append('images', {
        uri: asset.uri,
        type: asset.type || 'image/jpeg',
        name: asset.fileName || `category-${index + 1}.jpg`,
      });
    });
    try {
      if (editing) {
        const response = await api.put(`/categories/${form.catId}`, categoryData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        setCategories((current) => current.map((category) =>
          category.catId === form.catId ? response.data : category,
        ));
      } else {
        const response = await api.post('/categories', categoryData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        setCategories((current) => [response.data, ...current]);
      }
      setModalVisible(false);
      resetForm();
      Alert.alert(editing ? 'Category updated' : 'Category created');
    } catch (error) {
      Alert.alert('Could not save category', error?.message || 'Please try again.');
    }
  };

  const deleteCategory = (category) => {
    Alert.alert(
      'Delete category',
      `Are you sure you want to delete ${category.name}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await api.delete(`/categories/${category.catId}`);
              setCategories((current) => current.filter((item) => item.catId !== category.catId));
            } catch (error) {
              Alert.alert('Could not delete category', error?.message || 'Please try again.');
            }
          },
        },
      ],
    );
  };

  const stats = [
    {
      label: 'Total Categories',
      value: categories.length,
      sub: 'All category collections',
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
      label: 'Active',
      value: activeCount,
      sub: 'Currently available',
      status: 'Active',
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
      label: 'Inactive',
      value: inactiveCount,
      sub: 'Unavailable categories',
      status: 'Inactive',
      icon: AlertCircleIcon,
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
                Categories
              </Text>
              <Text numberOfLines={1} className="mt-0.5 text-xs text-muted">
                {loading
                  ? 'Organize your product catalog.'
                  : `${categories.length} collections · ${activeCount} active`}
              </Text>
            </View>
          </View>

          <View className="shrink-0 flex-row items-center gap-2">
            <Pressable
              accessibilityLabel="Refresh categories"
              accessibilityRole="button"
              className="h-10 w-10 items-center justify-center rounded-xl border border-border bg-background active:opacity-75 disabled:opacity-50"
              disabled={loading}
              onPress={loadCategories}
            >
              <RefreshIcon color={colors.primary} size={18} />
            </Pressable>
          </View>
        </View>
      </View>

      <ScrollView
        className="flex-1"
        contentContainerClassName="pb-28 pt-5"
        showsVerticalScrollIndicator={false}
      >
        <View className="w-full max-w-[1080px] self-center px-4">
          <View className={width >= 700 ? 'mb-4 flex-row gap-3' : 'mb-4 flex-row flex-wrap justify-between gap-y-3'}>
        {stats.map((stat) => {
          const Icon = stat.icon;
          const selected = stat.status !== 'All' && statusFilter === stat.status;
          const isAllWideOnMobile = width < 700 && stat.status === 'All';
          return (
            <Pressable
              key={stat.label}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              onPress={() => setStatusFilter((current) => stat.status === 'All'
                ? 'All'
                : current === stat.status ? 'All' : stat.status)}
              className={`relative justify-between overflow-hidden rounded-[22px] bg-surface p-3.5 shadow-sm active:scale-[0.98] active:opacity-85 ${
                width >= 700
                  ? 'min-h-[144px] flex-1'
                  : isAllWideOnMobile
                    ? 'min-h-[132px] w-full'
                    : 'min-h-[144px] w-[48.5%]'
              } ${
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
                  className="mt-1 text-[24px] font-black tracking-tight text-primary-dark"
                >
                  {stat.value}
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

      <View className="mb-4 h-12 flex-row items-center rounded-xl border border-border bg-surface px-3">
        <SearchIcon color={colors.muted} size={18} />
        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder="Search categories..."
          placeholderTextColor={colors.muted}
          className="h-12 flex-1 px-3 text-sm text-text"
        />
      </View>

      {loading ? (
        <View className="min-h-52 items-center justify-center rounded-2xl border border-border bg-surface">
          <ActivityIndicator color={colors.primary} />
        </View>
      ) : filteredCategories.length === 0 ? (
        <View className="min-h-52 items-center justify-center rounded-2xl border border-border bg-surface px-6">
          <SearchIcon color={colors.muted} size={28} />
          <Text className="mt-3 text-sm font-bold text-primary">No categories found</Text>
          <Text className="mt-1 text-xs text-muted">Adjust your search or status filter.</Text>
        </View>
      ) : (
        <View className={width >= 700 ? 'flex-row flex-wrap gap-4' : 'gap-3'}>
          {filteredCategories.map((category) => {
            const status = category.status || 'Active';
            const subcategoryNames = getSubcategories(category);
            const imageUrl = getCategoryImage(category);
            return (
              <View
                key={category.catId}
                className={width >= 700 ? 'w-[48%] rounded-2xl border border-border bg-surface p-4' : 'rounded-2xl border border-border bg-surface p-4'}
              >
                <View className="flex-row items-center">
                  <View className="h-14 w-14 items-center justify-center overflow-hidden rounded-xl bg-background">
                    {imageUrl ? (
                      <Image source={{ uri: imageUrl }} className="h-full w-full" resizeMode="cover" />
                    ) : (
                      <BoxIcon color={colors.primary} size={22} />
                    )}
                  </View>
                  <View className="ml-3 flex-1">
                    <Text className="text-sm font-bold text-text">{category.name}</Text>
                    <Text className="mt-1 text-[11px] text-muted">ID: {category.catId || 'N/A'}</Text>
                  </View>
                  <Text className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${status === 'Active' ? 'bg-green-100 text-green-700' : 'bg-background text-muted'}`}>
                    {status}
                  </Text>
                </View>
                <View className="mt-3 flex-row flex-wrap gap-1.5">
                  {subcategoryNames.map((subcategory) => (
                    <Text key={subcategory} className="rounded-md bg-background px-2 py-1 text-[10px] font-semibold text-primary">
                      {subcategory}
                    </Text>
                  ))}
                  {subcategoryNames.length === 0 ? (
                    <Text className="text-xs text-muted">No subcategories</Text>
                  ) : null}
                </View>
                <View className="mt-4 flex-row justify-end gap-2">
                  <Pressable onPress={() => openEdit(category)} className="h-10 flex-row items-center rounded-xl bg-primary px-3 active:opacity-70">
                    <EditIcon color={colors.surface} size={14} />
                    <Text className="ml-2 text-xs font-bold text-surface">Edit</Text>
                  </Pressable>
                  <Pressable onPress={() => deleteCategory(category)} className="h-10 w-10 items-center justify-center rounded-xl border border-red-200 bg-red-50 active:opacity-70">
                    <TrashIcon color={colors.danger} size={14} />
                  </Pressable>
                </View>
              </View>
            );
          })}
        </View>
      )}
        </View>
      </ScrollView>

      <View
        pointerEvents="box-none"
        style={{
          position: 'absolute',
          right: 20,
          bottom: Math.max(insets.bottom, 8) + 78,
          zIndex: 30,
          width: 58,
          height: 58,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Animated.View
          pointerEvents="none"
          style={{
            position: 'absolute',
            width: 58,
            height: 58,
            borderRadius: 29,
            borderWidth: 3,
            borderColor: '#D4A017',
            opacity: pulse.interpolate({
              inputRange: [0, 1],
              outputRange: [0.38, 0],
            }),
            transform: [{
              scale: pulse.interpolate({
                inputRange: [0, 1],
                outputRange: [0.72, 1.75],
              }),
            }],
          }}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Add new category"
          onPress={openAdd}
          className="active:opacity-85"
          style={{
            width: 58,
            height: 58,
            borderRadius: 29,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: colors.primary,
            elevation: 8,
          }}
        >
          <Text style={{ color: colors.surface, fontSize: 34, lineHeight: 38, fontWeight: '300' }}>+</Text>
        </Pressable>
      </View>

      <Modal
        visible={modalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setModalVisible(false)}
        statusBarTranslucent
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          className="flex-1 justify-end"
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close category form"
            onPress={() => setModalVisible(false)}
            className="absolute inset-0 bg-black/50"
          />
          <View
            className="rounded-t-[26px] bg-surface"
            style={{
              maxHeight: height - insets.top - 12,
              paddingBottom: insets.bottom,
              marginTop: insets.top + 12,
            }}
          >
            <View className="mb-1 mt-2 h-1 w-[38px] self-center rounded-full bg-border" />
            <View className="flex-row items-start justify-between rounded-t-[26px] bg-primary px-5 py-5">
              <View className="flex-1">
                <Text className="text-[10px] font-bold uppercase tracking-wider text-accent">Category Management</Text>
                <Text className="mt-1 text-xl font-black text-surface">{editing ? 'Edit Category' : 'Add New Category'}</Text>
              </View>
              <Pressable onPress={() => setModalVisible(false)} className="h-9 w-9 items-center justify-center rounded-xl bg-surface/10">
                <XIcon color={colors.surface} size={19} />
              </Pressable>
            </View>
            <ScrollView
              className="px-5 py-5"
              style={{ maxHeight: height - insets.top - insets.bottom - 190 }}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              <Text className="mb-1.5 text-xs font-bold text-text">Dress Category Name *</Text>
              <TextInput
                value={form.name}
                onChangeText={(name) => setForm((current) => ({ ...current, name }))}
                placeholder="e.g. Women's Dresses"
                placeholderTextColor={colors.muted}
                className="h-12 rounded-xl border border-border px-4 text-sm text-text"
              />
              <Text className="mb-1.5 mt-5 text-xs font-bold text-text">Description</Text>
              <TextInput
                value={form.description}
                onChangeText={(description) => setForm((current) => ({ ...current, description }))}
                placeholder="Describe this collection..."
                placeholderTextColor={colors.muted}
                multiline
                textAlignVertical="top"
                className="min-h-24 rounded-xl border border-border px-4 py-3 text-sm text-text"
              />
              <Text className="mb-1.5 mt-5 text-xs font-bold text-text">Subcategories</Text>
              <View className="min-h-20 rounded-xl border border-border p-3">
                {subcategories.map((subcategory) => (
                  <View key={subcategory} className="mb-2 flex-row items-center justify-between rounded-lg bg-background px-3 py-2">
                    <Text className="text-xs font-semibold text-primary">{subcategory}</Text>
                    <Pressable onPress={() => setSubcategories((current) => current.filter((item) => item !== subcategory))}>
                      <XIcon color={colors.danger} size={14} />
                    </Pressable>
                  </View>
                ))}
                <View className="flex-row items-center">
                  <TextInput
                    value={subInput}
                    onChangeText={setSubInput}
                    onSubmitEditing={addSubcategory}
                    placeholder="Add subcategory"
                    placeholderTextColor={colors.muted}
                    className="h-10 flex-1 text-sm text-text"
                  />
                  <Pressable onPress={addSubcategory} className="h-9 w-9 items-center justify-center rounded-lg bg-primary">
                    <PlusIcon color={colors.surface} size={16} />
                  </Pressable>
                </View>
              </View>
              <View className="mb-2 mt-5 flex-row items-center justify-between">
                <Text className="text-xs font-bold text-text">Category Images</Text>
                <Text className="text-[10px] text-muted">{existingImages.length + selectedImages.length}/20</Text>
              </View>
              <Pressable onPress={pickImages} className="min-h-28 items-center justify-center rounded-xl border-2 border-dashed border-border bg-background">
                <UploadIcon color={colors.primary} size={22} />
                <Text className="mt-2 text-xs font-bold text-primary">Upload category images</Text>
              </Pressable>
              {selectedImages.length > 0 ? (
                <View className="mt-3 flex-row flex-wrap gap-2">
                  {selectedImages.map((asset, index) => (
                    <View key={asset.uri || index} className="h-20 w-20 overflow-hidden rounded-xl">
                      <Image source={{ uri: asset.uri }} className="h-full w-full" resizeMode="cover" />
                    </View>
                  ))}
                </View>
              ) : null}
            </ScrollView>
            <View className="flex-row justify-end gap-3 border-t border-border px-5 py-4">
              <Pressable onPress={() => setModalVisible(false)} className="h-11 justify-center rounded-xl px-5">
                <Text className="text-sm font-bold text-text">Cancel</Text>
              </Pressable>
              <Pressable onPress={saveCategory} disabled={!form.name.trim()} className="h-11 justify-center rounded-xl bg-primary px-5">
                <Text className="text-sm font-bold text-surface">{editing ? 'Update Category' : 'Save Category'}</Text>
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}
