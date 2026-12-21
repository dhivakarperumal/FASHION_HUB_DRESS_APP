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
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { launchImageLibrary } from 'react-native-image-picker';
import ArrowLeftIcon from 'lucide-react-native/icons/arrow-left';
import ChevronRightIcon from 'lucide-react-native/icons/chevron-right';
import BoxIcon from 'lucide-react-native/icons/image';
import FileTextIcon from 'lucide-react-native/icons/file-text';
import LinkIcon from 'lucide-react-native/icons/link';
import PencilIcon from 'lucide-react-native/icons/square-pen';
import RefreshIcon from 'lucide-react-native/icons/refresh-cw';
import SearchIcon from 'lucide-react-native/icons/search';
import TrashIcon from 'lucide-react-native/icons/trash-2';
import UploadIcon from 'lucide-react-native/icons/upload-cloud';
import XIcon from 'lucide-react-native/icons/x';
import api, { API_BASE_URL } from '../../api';
import { colors } from '../../theme/colors';

const EMPTY_BANNER = {
  title: '',
  subtitle: '',
  description: '',
  image: '',
  mobile_image: '',
  link: '',
  type: 'hero',
  active: true,
};

function resolveAssetUrl(url) {
  if (!url || typeof url !== 'string') return '';
  if (/^https?:\/\//i.test(url) || url.startsWith('data:')) return url;
  const origin = API_BASE_URL.replace(/\/api\/?$/i, '');
  return `${origin}${url.startsWith('/') ? url : `/${url}`}`;
}

export default function BannerManagement({ onNavigate, onBack }) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [banners, setBanners] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [activeFilter, setActiveFilter] = useState('all');
  const [modalVisible, setModalVisible] = useState(false);
  const [editing, setEditing] = useState(false);
  const [banner, setBanner] = useState(EMPTY_BANNER);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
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

  const fetchBanners = useCallback(async (isRefresh = false) => {
    setLoading(!isRefresh);
    setLoadError('');
    try {
      const { data } = await api.get('/banners/manage');
      setBanners(Array.isArray(data) ? data : []);
    } catch (error) {
      setLoadError(error?.message || 'Could not load banners.');
      setBanners([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchBanners();
  }, [fetchBanners]);

  const filteredBanners = useMemo(() => banners.filter((item) => {
    const matchesSearch = String(item.title || '').toLowerCase().includes(search.trim().toLowerCase());
    const matchesType = typeFilter === 'all' || item.type === typeFilter;
    const matchesActive = activeFilter === 'all'
      || (activeFilter === 'active' ? Boolean(item.active) : !item.active);
    return matchesSearch && matchesType && matchesActive;
  }), [activeFilter, banners, search, typeFilter]);

  const openAdd = () => {
    setBanner({ ...EMPTY_BANNER });
    setEditing(false);
    setModalVisible(true);
  };

  const openEdit = (item) => {
    setBanner({
      ...EMPTY_BANNER,
      ...item,
      active: Boolean(item.active),
    });
    setEditing(true);
    setModalVisible(true);
  };

  const pickAndUpload = async (mobile = false) => {
    const result = await launchImageLibrary({
      mediaType: 'photo',
      selectionLimit: 1,
      quality: 0.85,
    });
    if (result.didCancel) return;
    if (result.errorCode) {
      Alert.alert('Could not open photos', result.errorMessage || 'Please try again.');
      return;
    }
    const asset = result.assets?.[0];
    if (!asset?.uri) return;
    setUploading(true);
    const formData = new FormData();
    formData.append('type', banner.type || 'hero');
    formData.append('image', {
      uri: asset.uri,
      type: asset.type || 'image/jpeg',
      name: asset.fileName || (mobile ? 'mobile-banner.jpg' : 'desktop-banner.jpg'),
    });
    try {
      const { data } = await api.post('/banners/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      if (!data?.url) throw new Error('Upload response did not include an image URL.');
      setBanner((current) => ({
        ...current,
        [mobile ? 'mobile_image' : 'image']: data.url,
      }));
    } catch (error) {
      Alert.alert('Upload failed', error?.message || 'Please try again.');
    } finally {
      setUploading(false);
    }
  };

  const saveBanner = async () => {
    if (!banner.image) {
      Alert.alert('Desktop image required', 'Upload a desktop banner image.');
      return;
    }
    setSaving(true);
    try {
      if (editing) await api.put(`/banners/${banner.id}`, banner);
      else await api.post('/banners', banner);
      setModalVisible(false);
      await fetchBanners(true);
      Alert.alert(editing ? 'Banner updated' : 'Banner added');
    } catch (error) {
      Alert.alert('Could not save banner', error?.message || 'Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const deleteBanner = (item) => {
    Alert.alert(
      'Delete banner',
      `Delete "${item.title || 'this banner'}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await api.delete(`/banners/${item.id}`);
              setBanners((current) => current.filter((bannerItem) => bannerItem.id !== item.id));
            } catch (error) {
              Alert.alert('Could not delete banner', error?.message || 'Please try again.');
            }
          },
        },
      ],
    );
  };

  const stats = [
    { key: 'all', label: 'Total Banners', value: banners.length, sub: 'All uploaded banners', color: colors.primary, icon: BoxIcon, iconBgClass: 'bg-primary', glowClass: 'bg-primary/10', borderClass: 'border-primary/20', pillBgClass: 'bg-primary/10', pillTextClass: 'text-primary' },
    { key: 'offer', label: 'Offer Banners', value: banners.filter((item) => item.type === 'offer').length, sub: 'Promotional sections', color: colors.warning, icon: FileTextIcon, iconBgClass: 'bg-warning', glowClass: 'bg-warning/10', borderClass: 'border-warning/20', pillBgClass: 'bg-warning/10', pillTextClass: 'text-warning' },
    { key: 'hero', label: 'Hero Section', value: banners.filter((item) => item.type === 'hero').length, sub: 'Primary page banners', color: colors.info, icon: LinkIcon, iconBgClass: 'bg-info', glowClass: 'bg-info/10', borderClass: 'border-info/20', pillBgClass: 'bg-info/10', pillTextClass: 'text-info' },
  ];

  const publishedCount = banners.filter((item) => item.active).length;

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
                Banners
              </Text>
              <Text numberOfLines={1} className="mt-0.5 text-xs text-muted">
                {loading
                  ? 'Manage hero and promotional banners.'
                  : `${banners.length} banners · ${publishedCount} published`}
              </Text>
            </View>
          </View>

          <View className="shrink-0 flex-row items-center gap-2">
            <Pressable
              accessibilityLabel="Refresh banners"
              accessibilityRole="button"
              className="h-10 w-10 items-center justify-center rounded-xl border border-border bg-background active:opacity-75 disabled:opacity-50"
              disabled={loading}
              onPress={() => fetchBanners(true)}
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
          <View className="flex-row flex-wrap justify-between gap-y-3">
        {stats.map((stat) => {
          const Icon = stat.icon;
          const selected = typeFilter === stat.key;
          return (
            <Pressable
              key={stat.key}
              onPress={() => setTypeFilter((current) => stat.key === 'all'
                ? 'all'
                : current === stat.key ? 'all' : stat.key)}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              className={`relative min-h-[144px] justify-between overflow-hidden rounded-[22px] border bg-surface p-3.5 shadow-sm active:scale-[0.98] active:opacity-85 w-[48.5%] ${selected ? 'border-2 border-accent' : stat.borderClass}`}
            >
              <View pointerEvents="none" className={`absolute -right-7 -top-7 h-24 w-24 rounded-full ${stat.glowClass}`} />
              <View pointerEvents="none" className={`absolute -bottom-8 -right-4 h-16 w-16 rounded-full opacity-60 ${stat.glowClass}`} />

              <View className="z-10 flex-row items-center justify-between">
                <View className={`h-11 w-11 items-center justify-center rounded-2xl shadow-sm ${stat.iconBgClass}`}>
                  <Icon color={colors.surface} size={20} strokeWidth={2.2} />
                </View>
                <View className="h-7 w-7 items-center justify-center rounded-full border border-border/60 bg-surface/90">
                  <ChevronRightIcon color={stat.color} size={15} strokeWidth={2.4} />
                </View>
              </View>

              <View className="z-10 mt-3.5">
                <Text numberOfLines={1} className="text-[11px] font-bold uppercase tracking-[0.4px] text-muted">
                  {stat.label}
                </Text>
                <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} className="mt-1 text-[24px] font-black tracking-tight text-primary-dark">
                  {stat.value}
                </Text>
              </View>

              <View className={`z-10 mt-2.5 max-w-full flex-row items-center gap-1.5 self-start rounded-full px-2.5 py-1 ${stat.pillBgClass}`}>
                <View className={`h-1.5 w-1.5 shrink-0 rounded-full ${stat.iconBgClass}`} />
                <Text numberOfLines={1} className={`shrink text-[10px] font-bold ${stat.pillTextClass}`}>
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
            placeholder="Search banners..."
            placeholderTextColor={colors.muted}
            className="h-12 flex-1 px-3 text-sm text-text"
          />
        </View>
        <Pressable onPress={() => fetchBanners(true)} className="h-12 w-12 items-center justify-center rounded-xl border border-border bg-surface">
          <RefreshIcon color={colors.primary} size={18} />
        </Pressable>
      </View>

      <View className="mt-3 flex-row gap-2">
        {['all', 'active', 'inactive'].map((status) => (
          <Pressable
            key={status}
            onPress={() => setActiveFilter(status)}
            className={`rounded-full border px-3 py-2 ${activeFilter === status ? 'border-primary bg-primary' : 'border-border bg-surface'}`}
          >
            <Text className={`text-xs font-bold ${activeFilter === status ? 'text-surface' : 'text-muted'}`}>
              {status === 'all' ? 'All' : status === 'active' ? 'Published' : 'Draft'}
            </Text>
          </Pressable>
        ))}
      </View>

      {loading ? (
        <View className="mt-4 min-h-52 items-center justify-center rounded-2xl border border-border bg-surface">
          <ActivityIndicator color={colors.primary} />
        </View>
      ) : loadError ? (
        <View className="mt-4 min-h-52 items-center justify-center rounded-2xl border border-border bg-surface px-6">
          <Text className="text-center text-sm font-bold text-danger">{loadError}</Text>
          <Pressable onPress={() => fetchBanners()} className="mt-4 h-11 justify-center rounded-xl bg-primary px-5">
            <Text className="text-xs font-bold text-surface">Try again</Text>
          </Pressable>
        </View>
      ) : filteredBanners.length === 0 ? (
        <View className="mt-4 min-h-52 items-center justify-center rounded-2xl border border-border bg-surface px-6">
          <BoxIcon color={colors.muted} size={28} />
          <Text className="mt-3 text-sm font-bold text-primary">No creative banners discovered</Text>
        </View>
      ) : (
        <View className={width >= 700 ? 'mt-4 flex-row flex-wrap gap-3' : 'mt-4 gap-3'}>
          {filteredBanners.map((item) => (
            <View
              key={item.id}
              className={`${width >= 700 ? 'w-[48%]' : 'w-full'} overflow-hidden rounded-2xl border border-border bg-surface`}
            >
              {item.image ? (
                <Image source={{ uri: resolveAssetUrl(item.image) }} resizeMode="cover" className="h-44 w-full bg-background" />
              ) : (
                <View className="h-44 items-center justify-center bg-background">
                  <BoxIcon color={colors.muted} size={32} />
                </View>
              )}
              <View className="p-4">
                <View className="flex-row items-start justify-between">
                  <View className="flex-1 pr-3">
                    <Text numberOfLines={1} className="text-sm font-bold text-text">{item.title || 'Untitled Banner'}</Text>
                    <Text numberOfLines={1} className="mt-1 text-xs text-muted">{item.subtitle || 'No subtitle'}</Text>
                  </View>
                  <Text className={`rounded-full px-2.5 py-1 text-[9px] font-bold ${item.active ? 'bg-success/10 text-success' : 'bg-background text-muted'}`}>
                    {item.active ? 'Published' : 'Draft'}
                  </Text>
                </View>
                <View className="mt-3 flex-row items-center justify-between">
                  <Text className="rounded-lg bg-primary/10 px-2 py-1 text-[10px] font-bold text-primary">{item.type || 'banner'}</Text>
                  {item.mobile_image ? <Text className="text-[10px] text-muted">Desktop + mobile</Text> : <Text className="text-[10px] text-muted">Desktop creative</Text>}
                </View>
                <View className="mt-4 flex-row justify-end gap-2">
                  <Pressable onPress={() => openEdit(item)} className="h-10 flex-row items-center rounded-xl bg-primary px-3">
                    <PencilIcon color={colors.surface} size={14} />
                    <Text className="ml-2 text-xs font-bold text-surface">Edit</Text>
                  </Pressable>
                  <Pressable onPress={() => deleteBanner(item)} className="h-10 w-10 items-center justify-center rounded-xl border border-red-200 bg-red-50">
                    <TrashIcon color={colors.danger} size={14} />
                  </Pressable>
                </View>
              </View>
            </View>
          ))}
        </View>
      )}
        </View>
      </ScrollView>

      <View
        pointerEvents="box-none"
        style={[styles.fabContainer, { bottom: Math.max(insets.bottom, 8) + 78 }]}
      >
        <Animated.View
          pointerEvents="none"
          style={[
            styles.fabPulse,
            {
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
            },
          ]}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Add banner"
          onPress={openAdd}
          style={styles.fab}
        >
          <Text style={styles.fabText}>+</Text>
        </Pressable>
      </View>

      <Modal visible={modalVisible} transparent animationType="slide" onRequestClose={() => !saving && setModalVisible(false)} statusBarTranslucent>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} className="flex-1 justify-end">
          <Pressable onPress={() => !saving && setModalVisible(false)} className="absolute inset-0 bg-black/50" />
          <View
            className="rounded-t-[26px] bg-surface"
            style={{ maxHeight: height - insets.top - 12, marginTop: insets.top + 12, paddingBottom: insets.bottom || 16 }}
          >
            <View className="mt-2 h-1 w-[38px] self-center rounded-full bg-border" />
            <View className="flex-row items-start justify-between px-5 py-4">
              <View className="flex-1 pr-3">
                <Text className="text-[10px] font-bold uppercase text-primary">Banner Studio</Text>
                <Text className="mt-1 text-xl font-black text-text">{editing ? 'Edit Promotion' : 'New Promotion'}</Text>
              </View>
              <Pressable disabled={saving || uploading} onPress={() => setModalVisible(false)} className="h-9 w-9 items-center justify-center rounded-full bg-background">
                <XIcon color={colors.muted} size={18} />
              </Pressable>
            </View>
            <ScrollView className="px-5" contentContainerClassName="pb-4" keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
              <View className="flex-row gap-3">
                <Pressable onPress={() => pickAndUpload(false)} disabled={uploading} className="h-36 flex-1 items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed border-border bg-background">
                  {banner.image ? <Image source={{ uri: resolveAssetUrl(banner.image) }} resizeMode="cover" className="h-full w-full" /> : (
                    <>
                      <UploadIcon color={colors.primary} size={20} />
                      <Text className="mt-2 text-xs font-bold text-text">Desktop Visual *</Text>
                    </>
                  )}
                </Pressable>
                <Pressable onPress={() => pickAndUpload(true)} disabled={uploading} className="h-36 flex-1 items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed border-border bg-background">
                  {banner.mobile_image ? <Image source={{ uri: resolveAssetUrl(banner.mobile_image) }} resizeMode="cover" className="h-full w-full" /> : (
                    <>
                      <UploadIcon color={colors.primary} size={20} />
                      <Text className="mt-2 text-xs font-bold text-text">Mobile Visual</Text>
                    </>
                  )}
                </Pressable>
              </View>
              {uploading ? <ActivityIndicator color={colors.primary} className="mt-3" /> : null}
              <Text className="mb-1.5 mt-5 text-xs font-bold text-text">Headline</Text>
              <TextInput value={banner.title} onChangeText={(title) => setBanner((current) => ({ ...current, title }))} placeholder="Catchy main title" placeholderTextColor={colors.muted} className="h-12 rounded-xl border border-border px-4 text-sm text-text" />
              <Text className="mb-1.5 mt-4 text-xs font-bold text-text">Subtitle</Text>
              <TextInput value={banner.subtitle} onChangeText={(subtitle) => setBanner((current) => ({ ...current, subtitle }))} placeholder="Supporting tag line" placeholderTextColor={colors.muted} className="h-12 rounded-xl border border-border px-4 text-sm text-text" />
              <Text className="mb-1.5 mt-4 text-xs font-bold text-text">Description</Text>
              <TextInput value={banner.description} onChangeText={(description) => setBanner((current) => ({ ...current, description }))} placeholder="Describe the offer or collection..." placeholderTextColor={colors.muted} multiline textAlignVertical="top" className="min-h-24 rounded-xl border border-border px-4 py-3 text-sm text-text" />
              <Text className="mb-1.5 mt-4 text-xs font-bold text-text">Action Destination (Link)</Text>
              <TextInput value={banner.link} onChangeText={(link) => setBanner((current) => ({ ...current, link }))} placeholder="e.g. /shop or https://..." placeholderTextColor={colors.muted} className="h-12 rounded-xl border border-border px-4 text-sm text-text" />
              <Text className="mb-1.5 mt-4 text-xs font-bold text-text">Target Section</Text>
              <View className="flex-row gap-2">
                {['hero', 'offer'].map((type) => (
                  <Pressable key={type} onPress={() => setBanner((current) => ({ ...current, type }))} className={`h-11 flex-1 items-center justify-center rounded-xl border ${banner.type === type ? 'border-primary bg-primary' : 'border-border bg-surface'}`}>
                    <Text className={`text-xs font-bold ${banner.type === type ? 'text-surface' : 'text-muted'}`}>{type === 'hero' ? 'Hero Section' : 'Offers'}</Text>
                  </Pressable>
                ))}
              </View>
              <View className="mt-4 flex-row items-center justify-between rounded-xl border border-border px-4 py-3">
                <Text className="text-xs font-bold text-text">Published on Website</Text>
                <Switch value={Boolean(banner.active)} onValueChange={(active) => setBanner((current) => ({ ...current, active }))} trackColor={{ false: colors.border, true: colors.primary }} />
              </View>
            </ScrollView>
            <View className="flex-row justify-end gap-2 border-t border-border px-5 py-4">
              <Pressable disabled={saving || uploading} onPress={() => setModalVisible(false)} className="h-11 justify-center rounded-xl border border-border px-4">
                <Text className="text-sm font-bold text-text">Cancel</Text>
              </Pressable>
              <Pressable disabled={saving || uploading} onPress={saveBanner} className="h-11 justify-center rounded-xl bg-primary px-5">
                <Text className="text-sm font-bold text-surface">{saving ? 'Saving...' : editing ? 'Save Changes' : 'Save Banner'}</Text>
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  fabContainer: {
    position: 'absolute',
    right: 20,
    zIndex: 30,
    width: 58,
    height: 58,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fabPulse: {
    position: 'absolute',
    width: 58,
    height: 58,
    borderRadius: 29,
    borderWidth: 3,
    borderColor: '#D4A017',
  },
  fab: {
    width: 58,
    height: 58,
    borderRadius: 29,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
    elevation: 8,
  },
  fabText: {
    color: colors.surface,
    fontSize: 34,
    lineHeight: 38,
    fontWeight: '300',
  },
});
