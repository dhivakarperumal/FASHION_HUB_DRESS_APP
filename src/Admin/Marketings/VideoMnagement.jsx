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
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { launchImageLibrary } from 'react-native-image-picker';
import ArrowLeftIcon from 'lucide-react-native/icons/arrow-left';
import ChevronRightIcon from 'lucide-react-native/icons/chevron-right';
import BadgeCheckIcon from 'lucide-react-native/icons/badge-check';
import CircleSlashIcon from 'lucide-react-native/icons/circle-slash';
import PencilIcon from 'lucide-react-native/icons/square-pen';
import RefreshIcon from 'lucide-react-native/icons/refresh-cw';
import SearchIcon from 'lucide-react-native/icons/search';
import TrashIcon from 'lucide-react-native/icons/trash-2';
import UploadIcon from 'lucide-react-native/icons/upload-cloud';
import VideoIcon from 'lucide-react-native/icons/video';
import XIcon from 'lucide-react-native/icons/x';
import api, { API_BASE_URL } from '../../api';
import { colors } from '../../theme/colors';

const EMPTY_VIDEO = { title: '', videoId: '', thumbnail: '', type: 'youtube', active: true };

function resolveMediaUrl(url) {
  if (!url || typeof url !== 'string') return '';
  if (/^https?:\/\//i.test(url) || url.startsWith('data:')) return url;
  const origin = API_BASE_URL.replace(/\/api\/?$/i, '');
  return `${origin}${url.startsWith('/') ? url : `/${url}`}`;
}

function getYoutubeId(value) {
  if (!value) return '';
  try {
    const url = new URL(value);
    if (url.hostname === 'youtu.be') return url.pathname.slice(1).split('/')[0];
    if (url.searchParams.get('v')) return url.searchParams.get('v');
    const parts = url.pathname.split('/').filter(Boolean);
    return parts[0] === 'shorts' || parts[0] === 'embed' ? parts[1] : value;
  } catch {
    return value.trim();
  }
}

export default function VideoMnagement({ onNavigate, onBack }) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [videos, setVideos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [modalVisible, setModalVisible] = useState(false);
  const [editing, setEditing] = useState(false);
  const [currentVideo, setCurrentVideo] = useState(EMPTY_VIDEO);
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

  const fetchVideos = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const { data } = await api.get('/videos');
      if (!Array.isArray(data)) throw new Error('The server returned invalid video data.');
      setVideos(data);
    } catch (error) {
      setLoadError(error?.message || 'Could not load videos.');
      setVideos([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchVideos();
  }, [fetchVideos]);

  const filteredVideos = useMemo(() => {
    const query = search.trim().toLowerCase();
    return videos.filter((video) => {
      const matchesSearch = !query || String(video.title || '').toLowerCase().includes(query);
      const isActive = video.active !== false;
      return matchesSearch && (statusFilter === 'all'
        || (statusFilter === 'active' ? isActive : !isActive));
    });
  }, [search, statusFilter, videos]);

  const openModal = (video = null) => {
    setEditing(Boolean(video));
    setCurrentVideo(video ? {
      ...EMPTY_VIDEO,
      ...video,
      videoId: video.videoId || video.video_id || '',
      active: video.active !== false,
    } : { ...EMPTY_VIDEO });
    setModalVisible(true);
  };

  const uploadAsset = async (kind) => {
    const result = await launchImageLibrary({
      mediaType: kind === 'video' ? 'video' : 'photo',
      selectionLimit: 1,
    });
    if (result.didCancel) return;
    if (result.errorCode) {
      Alert.alert('Could not open media', result.errorMessage || 'Please try again.');
      return;
    }
    const asset = result.assets?.[0];
    if (!asset?.uri) return;
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append(kind === 'video' ? 'video' : 'image', {
        uri: asset.uri,
        type: asset.type || (kind === 'video' ? 'video/mp4' : 'image/jpeg'),
        name: asset.fileName || (kind === 'video' ? 'showcase.mp4' : 'thumbnail.jpg'),
      });
      const endpoint = kind === 'video'
        ? '/videos/upload'
        : '/videos/upload-thumbnail';
      const { data } = await api.post(endpoint, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      if (!data?.url) throw new Error('Upload response did not include a URL.');
      setCurrentVideo((current) => kind === 'video'
        ? { ...current, videoId: data.url, type: 'custom' }
        : { ...current, thumbnail: data.url });
    } catch (error) {
      Alert.alert('Upload failed', error?.message || 'Please try again.');
    } finally {
      setUploading(false);
    }
  };

  const saveVideo = async () => {
    if (!currentVideo.title.trim()) {
      Alert.alert('Title required', 'Enter a video title.');
      return;
    }
    if (!currentVideo.videoId.trim()) {
      Alert.alert('Video source required', 'Add a YouTube link or upload a video.');
      return;
    }
    setSaving(true);
    try {
      const payload = { ...currentVideo, title: currentVideo.title.trim() };
      if (editing) await api.put(`/videos/${currentVideo.id}`, payload);
      else await api.post('/videos', payload);
      setModalVisible(false);
      await fetchVideos();
      Alert.alert(editing ? 'Video updated' : 'Video added');
    } catch (error) {
      Alert.alert('Could not save video', error?.message || 'Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const deleteVideo = (video) => {
    Alert.alert(`Delete "${video.title}"?`, 'This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await api.delete(`/videos/${video.id}`);
            setVideos((current) => current.filter((item) => item.id !== video.id));
          } catch (error) {
            Alert.alert('Could not delete video', error?.message || 'Please try again.');
          }
        },
      },
    ]);
  };

  const activeCount = videos.filter((video) => video.active !== false).length;
  const stats = [
    { key: 'all', label: 'Total Videos', value: videos.length, sub: 'All uploaded videos', color: colors.primary, icon: VideoIcon, iconBgClass: 'bg-primary', glowClass: 'bg-primary/10', borderClass: 'border-primary/20', pillBgClass: 'bg-primary/10', pillTextClass: 'text-primary' },
    { key: 'active', label: 'Active Videos', value: activeCount, sub: 'Available in showcase', color: colors.success, icon: BadgeCheckIcon, iconBgClass: 'bg-success', glowClass: 'bg-success/10', borderClass: 'border-success/20', pillBgClass: 'bg-success/10', pillTextClass: 'text-success' },
    { key: 'inactive', label: 'Inactive Videos', value: videos.length - activeCount, sub: 'Currently hidden', color: colors.warning, icon: CircleSlashIcon, iconBgClass: 'bg-warning', glowClass: 'bg-warning/10', borderClass: 'border-warning/20', pillBgClass: 'bg-warning/10', pillTextClass: 'text-warning' },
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
                Videos
              </Text>
              <Text numberOfLines={1} className="mt-0.5 text-xs text-muted">
                {loading
                  ? 'Manage showcase videos and reels.'
                  : `${videos.length} videos · ${activeCount} active`}
              </Text>
            </View>
          </View>

          <View className="shrink-0 flex-row items-center gap-2">
            <Pressable
              accessibilityLabel="Refresh videos"
              accessibilityRole="button"
              className="h-10 w-10 items-center justify-center rounded-xl border border-border bg-background active:opacity-75 disabled:opacity-50"
              disabled={loading}
              onPress={fetchVideos}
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
          const selected = statusFilter === stat.key;
          return (
            <Pressable
              key={stat.key}
              onPress={() => setStatusFilter(stat.key)}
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
          <TextInput value={search} onChangeText={setSearch} placeholder="Search videos..." placeholderTextColor={colors.muted} className="h-12 flex-1 px-3 text-sm text-text" />
        </View>
      </View>

      {loading ? (
        <View className="mt-4 min-h-52 items-center justify-center rounded-2xl border border-border bg-surface">
          <ActivityIndicator color={colors.primary} />
          <Text className="mt-3 text-xs font-bold text-muted">Loading videos...</Text>
        </View>
      ) : loadError ? (
        <View className="mt-4 min-h-52 items-center justify-center rounded-2xl border border-border bg-surface px-6">
          <Text className="text-center text-sm font-bold text-danger">{loadError}</Text>
          <Pressable onPress={fetchVideos} className="mt-4 h-11 justify-center rounded-xl bg-primary px-5">
            <Text className="text-xs font-bold text-surface">Retry</Text>
          </Pressable>
        </View>
      ) : filteredVideos.length === 0 ? (
        <View className="mt-4 min-h-52 items-center justify-center rounded-2xl border border-border bg-surface px-6">
          <VideoIcon color={colors.muted} size={28} />
          <Text className="mt-3 text-sm font-bold text-primary">No videos found</Text>
        </View>
      ) : (
        <View className={width >= 700 ? 'mt-4 flex-row flex-wrap gap-3' : 'mt-4 gap-3'}>
          {filteredVideos.map((video) => {
            const youtubeId = getYoutubeId(video.videoId);
            const thumbnail = video.thumbnail
              ? resolveMediaUrl(video.thumbnail)
              : video.type === 'youtube' && youtubeId
                ? `https://img.youtube.com/vi/${youtubeId}/hqdefault.jpg`
                : '';
            return (
              <View key={video.id} className={`${width >= 700 ? 'w-[48%]' : 'w-full'} overflow-hidden rounded-2xl border border-border bg-surface`}>
                {thumbnail ? (
                  <Image source={{ uri: thumbnail }} resizeMode="cover" className="h-44 w-full bg-background" />
                ) : (
                  <View className="h-44 items-center justify-center bg-background">
                    <VideoIcon color={colors.muted} size={32} />
                  </View>
                )}
                <View className="p-4">
                  <View className="flex-row items-start justify-between">
                    <View className="flex-1 pr-3">
                      <Text numberOfLines={1} className="text-sm font-bold text-text">{video.title || 'Untitled Video'}</Text>
                      <Text numberOfLines={1} className="mt-1 text-[10px] text-muted">{video.type === 'youtube' ? video.videoId : 'Uploaded file'}</Text>
                    </View>
                    <Text className={`rounded-full px-2 py-1 text-[9px] font-bold ${video.active === false ? 'bg-background text-muted' : 'bg-success/10 text-success'}`}>
                      {video.active === false ? 'Inactive' : 'Active'}
                    </Text>
                  </View>
                  <View className="mt-4 flex-row justify-end gap-2">
                    <Pressable onPress={() => openModal(video)} className="h-9 flex-row items-center rounded-lg bg-primary px-3">
                      <PencilIcon color={colors.surface} size={13} />
                      <Text className="ml-1.5 text-xs font-bold text-surface">Edit</Text>
                    </Pressable>
                    <Pressable onPress={() => deleteVideo(video)} className="h-9 w-9 items-center justify-center rounded-lg border border-red-200 bg-red-50">
                      <TrashIcon color={colors.danger} size={14} />
                    </Pressable>
                  </View>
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
          accessibilityLabel="Add video"
          onPress={() => openModal()}
          style={styles.fab}
        >
          <Text style={styles.fabText}>+</Text>
        </Pressable>
      </View>

      <Modal visible={modalVisible} transparent animationType="slide" onRequestClose={() => !saving && setModalVisible(false)} statusBarTranslucent>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} className="flex-1 justify-end">
          <Pressable onPress={() => !saving && setModalVisible(false)} className="absolute inset-0 bg-black/50" />
          <View className="rounded-t-[26px] bg-surface" style={{ maxHeight: height - insets.top - 12, marginTop: insets.top + 12, paddingBottom: insets.bottom || 16 }}>
            <View className="mt-2 h-1 w-[38px] self-center rounded-full bg-border" />
            <View className="flex-row items-start justify-between px-5 py-4">
              <View>
                <Text className="text-[10px] font-bold uppercase text-primary">Media Studio</Text>
                <Text className="mt-1 text-xl font-black text-text">{editing ? 'Edit Showcase Video' : 'New Showcase Video'}</Text>
              </View>
              <Pressable disabled={saving || uploading} onPress={() => setModalVisible(false)} className="h-9 w-9 items-center justify-center rounded-full bg-background">
                <XIcon color={colors.muted} size={18} />
              </Pressable>
            </View>
            <ScrollView className="px-5" contentContainerClassName="pb-4" keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
              <Text className="mb-1.5 text-xs font-bold text-text">Video Title *</Text>
              <TextInput value={currentVideo.title} onChangeText={(title) => setCurrentVideo((current) => ({ ...current, title }))} placeholder="Exclusive showcase" placeholderTextColor={colors.muted} className="h-12 rounded-xl border border-border px-4 text-sm text-text" />

              <Text className="mb-1.5 mt-4 text-xs font-bold text-text">Cover Thumbnail</Text>
              <Pressable disabled={uploading} onPress={() => uploadAsset('thumbnail')} className="h-28 items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed border-border bg-background">
                {currentVideo.thumbnail ? (
                  <Image source={{ uri: resolveMediaUrl(currentVideo.thumbnail) }} resizeMode="cover" className="h-full w-full" />
                ) : (
                  <>
                    <UploadIcon color={colors.primary} size={22} />
                    <Text className="mt-2 text-xs font-bold text-text">Upload Custom Cover</Text>
                  </>
                )}
              </Pressable>

              <Text className="mb-1.5 mt-4 text-xs font-bold text-text">Video Source</Text>
              <View className="flex-row gap-2">
                {[
                  ['youtube', 'YouTube'],
                  ['custom', 'Upload File'],
                ].map(([type, label]) => (
                  <Pressable key={type} onPress={() => setCurrentVideo((current) => ({ ...current, type, videoId: '' }))} className={`h-11 flex-1 items-center justify-center rounded-xl border ${currentVideo.type === type ? 'border-primary bg-primary' : 'border-border bg-surface'}`}>
                    <Text className={`text-xs font-bold ${currentVideo.type === type ? 'text-surface' : 'text-muted'}`}>{label}</Text>
                  </Pressable>
                ))}
              </View>

              {currentVideo.type === 'youtube' ? (
                <>
                  <Text className="mb-1.5 mt-4 text-xs font-bold text-text">YouTube Video ID or Link *</Text>
                  <TextInput value={currentVideo.videoId} onChangeText={(videoId) => setCurrentVideo((current) => ({ ...current, videoId }))} placeholder="Video ID or YouTube URL" placeholderTextColor={colors.muted} className="h-12 rounded-xl border border-border px-4 text-sm text-text" />
                </>
              ) : (
                <Pressable disabled={uploading} onPress={() => uploadAsset('video')} className="mt-4 h-28 items-center justify-center rounded-2xl border-2 border-dashed border-border bg-background">
                  {uploading ? <ActivityIndicator color={colors.primary} /> : (
                    <>
                      <UploadIcon color={colors.primary} size={22} />
                      <Text className="mt-2 text-xs font-bold text-text">{currentVideo.videoId ? 'Replace Video File' : 'Choose Video File'}</Text>
                      {currentVideo.videoId ? <Text numberOfLines={1} className="mt-1 max-w-[90%] text-[10px] text-muted">{currentVideo.videoId}</Text> : null}
                    </>
                  )}
                </Pressable>
              )}

              <Text className="mb-1.5 mt-4 text-xs font-bold text-text">Showcase Status</Text>
              <View className="flex-row gap-2">
                {[true, false].map((active) => (
                  <Pressable key={String(active)} onPress={() => setCurrentVideo((current) => ({ ...current, active }))} className={`h-11 flex-1 items-center justify-center rounded-xl border ${currentVideo.active === active ? 'border-primary bg-primary' : 'border-border bg-surface'}`}>
                    <Text className={`text-xs font-bold ${currentVideo.active === active ? 'text-surface' : 'text-muted'}`}>{active ? 'Active' : 'Inactive'}</Text>
                  </Pressable>
                ))}
              </View>
            </ScrollView>
            <View className="flex-row justify-end gap-2 border-t border-border px-5 py-4">
              <Pressable disabled={saving || uploading} onPress={() => setModalVisible(false)} className="h-11 justify-center rounded-xl border border-border px-4">
                <Text className="text-sm font-bold text-text">Cancel</Text>
              </Pressable>
              <Pressable disabled={saving || uploading} onPress={saveVideo} className="h-11 justify-center rounded-xl bg-primary px-5">
                <Text className="text-sm font-bold text-surface">{saving ? 'Processing...' : editing ? 'Save Changes' : 'Launch Showcase'}</Text>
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
