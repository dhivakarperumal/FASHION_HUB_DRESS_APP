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
import MessageIcon from 'lucide-react-native/icons/message-square';
import RefreshIcon from 'lucide-react-native/icons/refresh-cw';
import SearchIcon from 'lucide-react-native/icons/search';
import StarIcon from 'lucide-react-native/icons/star';
import TrashIcon from 'lucide-react-native/icons/trash-2';
import UploadIcon from 'lucide-react-native/icons/upload-cloud';
import XIcon from 'lucide-react-native/icons/x';
import api, { API_BASE_URL } from '../../api';
import { colors } from '../../theme/colors';

function resolveReviewImage(image) {
  if (!image) return '';
  if (/^(https?:|data:|blob:)/i.test(image)) return image;
  const origin = API_BASE_URL.replace(/\/api\/?$/i, '');
  return `${origin}${image.startsWith('/') ? image : `/${image}`}`;
}

export default function Review({ onNavigate, onBack }) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [reviews, setReviews] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [replyId, setReplyId] = useState(null);
  const [replyText, setReplyText] = useState('');
  const [addVisible, setAddVisible] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [imageUploading, setImageUploading] = useState(false);
  const [products, setProducts] = useState([]);
  const [newReview, setNewReview] = useState({
    user_name: '',
    product_id: '',
    product_name: '',
    rating: 5,
    comment: '',
    review_image: null,
  });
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

  const fetchReviews = useCallback(async (isRefresh = false) => {
    isRefresh ? setRefreshing(true) : setLoading(true);
    try {
      const params = {};
      if (filter !== 'All') params.status = filter;
      if (search) params.search = search;
      const { data } = await api.get('/reviews/admin/all', { params });
      setReviews(Array.isArray(data?.reviews) ? data.reviews : []);
      setStats(data?.stats || null);
    } catch (error) {
      Alert.alert('Could not load reviews', error?.message || 'Please try again.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [filter, search]);

  useEffect(() => {
    const timeout = setTimeout(() => fetchReviews(Boolean(reviews.length)), 250);
    return () => clearTimeout(timeout);
  }, [fetchReviews, reviews.length]);

  const loadProducts = useCallback(async () => {
    try {
      const { data } = await api.get('/products/mine', { params: { limit: 100 } });
      const rows = Array.isArray(data?.products) ? data.products : Array.isArray(data) ? data : [];
      setProducts(rows);
    } catch (error) {
      Alert.alert('Could not load products', error?.message || 'Please try again.');
    }
  }, []);

  useEffect(() => {
    if (addVisible) loadProducts();
  }, [addVisible, loadProducts]);

  const filteredReviews = useMemo(() => reviews, [reviews]);

  const updateStatus = async (reviewId, status) => {
    if (refreshing) return;
    try {
      await api.put(`/reviews/admin/${reviewId}/status`, { status });
      await fetchReviews(true);
    } catch (error) {
      Alert.alert('Could not update status', error?.message || 'Please try again.');
    }
  };

  const deleteReview = (review) => {
    Alert.alert('Delete review?', 'This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await api.delete(`/reviews/admin/${review.id}`);
            setReviews((current) => current.filter((item) => item.id !== review.id));
          } catch (error) {
            Alert.alert('Could not delete review', error?.message || 'Please try again.');
          }
        },
      },
    ]);
  };

  const submitReply = async () => {
    if (!replyId || !replyText.trim()) return;
    try {
      await api.put(`/reviews/admin/${replyId}/reply`, { admin_reply: replyText.trim() });
      setReplyId(null);
      setReplyText('');
      await fetchReviews(true);
    } catch (error) {
      Alert.alert('Could not add reply', error?.message || 'Please try again.');
    }
  };

  const uploadReviewImage = async () => {
    const result = await launchImageLibrary({ mediaType: 'photo', selectionLimit: 1, quality: 0.8 });
    if (result.didCancel) return;
    if (result.errorCode) {
      Alert.alert('Could not open photos', result.errorMessage || 'Please try again.');
      return;
    }
    const asset = result.assets?.[0];
    if (!asset?.uri) return;
    setImageUploading(true);
    const formData = new FormData();
    formData.append('image', {
      uri: asset.uri,
      type: asset.type || 'image/jpeg',
      name: asset.fileName || 'review.jpg',
    });
    try {
      const { data } = await api.post('/reviews/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setNewReview((current) => ({ ...current, review_image: data.url }));
    } catch (error) {
      Alert.alert('Image upload failed', error?.message || 'Please try again.');
    } finally {
      setImageUploading(false);
    }
  };

  const submitReview = async () => {
    if (!newReview.user_name.trim() || !newReview.comment.trim()) {
      Alert.alert('Required fields', 'Enter customer name and review comment.');
      return;
    }
    setSubmitting(true);
    try {
      await api.post('/reviews', {
        ...newReview,
        product_id: newReview.product_id ? Number(newReview.product_id) : null,
      });
      setAddVisible(false);
      setNewReview({ user_name: '', product_id: '', product_name: '', rating: 5, comment: '', review_image: null });
      await fetchReviews(true);
    } catch (error) {
      Alert.alert('Could not create review', error?.message || 'Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const statsCards = [
    { label: 'Total Reviews', value: stats?.total_reviews || 0, sub: 'All customer feedback', icon: MessageIcon, color: colors.primary, iconBgClass: 'bg-primary', glowClass: 'bg-primary/10', borderClass: 'border-primary/20', pillBgClass: 'bg-primary/10', pillTextClass: 'text-primary' },
    { label: 'Avg Rating', value: stats?.average_rating || 0, sub: 'Average review score', icon: StarIcon, color: colors.warning, iconBgClass: 'bg-warning', glowClass: 'bg-warning/10', borderClass: 'border-warning/20', pillBgClass: 'bg-warning/10', pillTextClass: 'text-warning' },
    { label: 'Pending', value: stats?.pending_count || 0, sub: 'Awaiting moderation', icon: MessageIcon, color: colors.danger, iconBgClass: 'bg-danger', glowClass: 'bg-danger/10', borderClass: 'border-danger/20', pillBgClass: 'bg-danger/10', pillTextClass: 'text-danger' },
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
              <Text numberOfLines={1} className="text-[18px] font-extrabold tracking-tight text-primary-dark">
                Reviews
              </Text>
              <Text numberOfLines={1} className="mt-0.5 text-xs text-muted">
                {loading ? 'Moderate customer feedback.' : `${reviews.length} reviews · ${stats?.pending_count || 0} pending`}
              </Text>
            </View>
          </View>
          <Pressable
            accessibilityLabel="Refresh reviews"
            accessibilityRole="button"
            disabled={loading || refreshing}
            onPress={() => fetchReviews(true)}
            className="h-10 w-10 items-center justify-center rounded-xl border border-border bg-background active:opacity-75 disabled:opacity-50"
          >
            <RefreshIcon color={colors.primary} size={18} />
          </Pressable>
        </View>
      </View>

      <ScrollView
        className="flex-1"
        contentContainerClassName="pb-28 pt-5"
        showsVerticalScrollIndicator={false}
      >
        <View className="w-full max-w-[1080px] self-center px-4">
      <View className="flex-row flex-wrap justify-between gap-y-3">
        {statsCards.map((card) => {
          const Icon = card.icon;
          return (
            <View
              key={card.label}
              className={`relative min-h-[144px] justify-between overflow-hidden rounded-[22px] border bg-surface p-3.5 shadow-sm w-[48.5%] ${card.borderClass}`}
            >
              <View pointerEvents="none" className={`absolute -right-7 -top-7 h-24 w-24 rounded-full ${card.glowClass}`} />
              <View pointerEvents="none" className={`absolute -bottom-8 -right-4 h-16 w-16 rounded-full opacity-60 ${card.glowClass}`} />

              <View className="z-10 flex-row items-center justify-between">
                <View className={`h-11 w-11 items-center justify-center rounded-2xl shadow-sm ${card.iconBgClass}`}>
                  <Icon color={colors.surface} size={20} strokeWidth={2.2} />
                </View>
                <View className="h-7 w-7 items-center justify-center rounded-full border border-border/60 bg-surface/90">
                  <ChevronRightIcon color={card.color} size={15} strokeWidth={2.4} />
                </View>
              </View>

              <View className="z-10 mt-3.5">
                <Text numberOfLines={1} className="text-[11px] font-bold uppercase tracking-[0.4px] text-muted">{card.label}</Text>
                <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} className="mt-1 text-[24px] font-black tracking-tight text-primary-dark">
                  {card.value}
                </Text>
              </View>

              <View className={`z-10 mt-2.5 max-w-full flex-row items-center gap-1.5 self-start rounded-full px-2.5 py-1 ${card.pillBgClass}`}>
                <View className={`h-1.5 w-1.5 shrink-0 rounded-full ${card.iconBgClass}`} />
                <Text numberOfLines={1} className={`shrink text-[10px] font-bold ${card.pillTextClass}`}>
                  {card.sub}
                </Text>
              </View>
            </View>
          );
        })}
      </View>

      <View className="mt-4 flex-row items-center gap-2">
        <View className="h-12 flex-1 flex-row items-center rounded-xl border border-border bg-surface px-3">
          <SearchIcon color={colors.muted} size={18} />
          <TextInput value={search} onChangeText={setSearch} placeholder="Search reviews..." placeholderTextColor={colors.muted} className="h-12 flex-1 px-3 text-sm text-text" />
        </View>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mt-3">
        {['All', 'Pending', 'Published', 'Flagged'].map((status) => (
          <Pressable key={status} onPress={() => setFilter(status)} className={`mr-2 rounded-full border px-3 py-2 ${filter === status ? 'border-primary bg-primary' : 'border-border bg-surface'}`}>
            <Text className={`text-xs font-bold ${filter === status ? 'text-surface' : 'text-muted'}`}>{status}</Text>
          </Pressable>
        ))}
      </ScrollView>

      {loading ? (
        <View className="mt-4 min-h-52 items-center justify-center rounded-2xl border border-border bg-surface">
          <ActivityIndicator color={colors.primary} />
        </View>
      ) : filteredReviews.length === 0 ? (
        <View className="mt-4 min-h-52 items-center justify-center rounded-2xl border border-border bg-surface px-6">
          <MessageIcon color={colors.muted} size={28} />
          <Text className="mt-3 text-sm font-bold text-primary">No reviews found</Text>
        </View>
      ) : (
        <View className={width >= 700 ? 'mt-4 flex-row flex-wrap gap-3' : 'mt-4 gap-3'}>
          {filteredReviews.map((review) => (
            <View key={review.id} className={`${width >= 700 ? 'w-[48%]' : 'w-full'} rounded-2xl border border-border bg-surface p-4`}>
              <View className="flex-row items-start justify-between">
                <View className="flex-1 pr-3">
                  <Text className="text-sm font-bold text-text">{review.user_name}</Text>
                  <Text className="mt-1 text-[10px] text-muted">{review.product_name || 'Product Deleted'}</Text>
                </View>
                <Text className="rounded-full bg-background px-2 py-1 text-[9px] font-bold text-muted">{review.status}</Text>
              </View>
              <View className="mt-3 flex-row">
                {[1, 2, 3, 4, 5].map((star) => (
                  <StarIcon key={star} color={star <= Number(review.rating) ? '#D4A017' : colors.border} fill={star <= Number(review.rating) ? '#D4A017' : 'transparent'} size={16} />
                ))}
              </View>
              <Text className="mt-3 text-xs leading-5 text-text">"{review.comment}"</Text>
              {review.review_image ? (
                <Image source={{ uri: resolveReviewImage(review.review_image) }} resizeMode="cover" className="mt-3 h-32 w-full rounded-xl bg-background" />
              ) : null}
              {review.admin_reply ? (
                <View className="mt-3 rounded-xl bg-primary/5 p-3">
                  <Text className="text-[9px] font-bold uppercase text-primary">Official Reply</Text>
                  <Text className="mt-1 text-[11px] text-muted">{review.admin_reply}</Text>
                </View>
              ) : null}
              <View className="mt-4 flex-row justify-end gap-2 border-t border-border pt-3">
                {review.status !== 'Published' ? (
                  <Pressable onPress={() => updateStatus(review.id, 'Published')} className="h-9 items-center justify-center rounded-lg bg-success/10 px-3">
                    <Text className="text-xs font-bold text-success">Approve</Text>
                  </Pressable>
                ) : null}
                {review.status !== 'Flagged' ? (
                  <Pressable onPress={() => updateStatus(review.id, 'Flagged')} className="h-9 items-center justify-center rounded-lg bg-warning/10 px-3">
                    <Text className="text-xs font-bold text-warning">Flag</Text>
                  </Pressable>
                ) : null}
                <Pressable onPress={() => { setReplyId(review.id); setReplyText(review.admin_reply || ''); }} className="h-9 items-center justify-center rounded-lg bg-primary/10 px-3">
                  <Text className="text-xs font-bold text-primary">Reply</Text>
                </Pressable>
                <Pressable onPress={() => deleteReview(review)} className="h-9 w-9 items-center justify-center rounded-lg border border-red-200 bg-red-50">
                  <TrashIcon color={colors.danger} size={14} />
                </Pressable>
              </View>
            </View>
          ))}
        </View>
      )}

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
          accessibilityLabel="Add review"
          onPress={() => setAddVisible(true)}
          style={styles.fab}
        >
          <Text style={styles.fabText}>+</Text>
        </Pressable>
      </View>

      <Modal visible={Boolean(replyId)} transparent animationType="slide" onRequestClose={() => setReplyId(null)} statusBarTranslucent>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} className="flex-1 justify-end">
          <Pressable onPress={() => setReplyId(null)} className="absolute inset-0 bg-black/50" />
          <View className="rounded-t-[26px] bg-surface px-5 pb-4" style={{ paddingBottom: insets.bottom || 16 }}>
            <View className="mt-2 h-1 w-[38px] self-center rounded-full bg-border" />
            <Text className="py-4 text-lg font-black text-text">Official Reply</Text>
            <TextInput value={replyText} onChangeText={setReplyText} multiline textAlignVertical="top" placeholder="Write your official response..." placeholderTextColor={colors.muted} className="min-h-28 rounded-xl border border-border px-4 py-3 text-sm text-text" />
            <View className="mt-4 flex-row justify-end gap-2">
              <Pressable onPress={() => setReplyId(null)} className="h-11 justify-center rounded-xl border border-border px-4"><Text className="text-sm font-bold text-text">Cancel</Text></Pressable>
              <Pressable onPress={submitReply} disabled={!replyText.trim()} className="h-11 justify-center rounded-xl bg-primary px-5"><Text className="text-sm font-bold text-surface">Send Reply</Text></Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      <Modal visible={addVisible} transparent animationType="slide" onRequestClose={() => !submitting && setAddVisible(false)} statusBarTranslucent>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} className="flex-1 justify-end">
          <Pressable onPress={() => !submitting && setAddVisible(false)} className="absolute inset-0 bg-black/50" />
          <View className="rounded-t-[26px] bg-surface" style={{ maxHeight: height - insets.top - 12, marginTop: insets.top + 12, paddingBottom: insets.bottom || 16 }}>
            <View className="mt-2 h-1 w-[38px] self-center rounded-full bg-border" />
            <View className="flex-row items-start justify-between px-5 py-4">
              <View>
                <Text className="text-[10px] font-bold uppercase text-primary">Review Studio</Text>
                <Text className="mt-1 text-xl font-black text-text">Create Manual Review</Text>
              </View>
              <Pressable disabled={submitting || imageUploading} onPress={() => setAddVisible(false)} className="h-9 w-9 items-center justify-center rounded-full bg-background">
                <XIcon color={colors.muted} size={18} />
              </Pressable>
            </View>
            <ScrollView className="px-5" contentContainerClassName="pb-4" keyboardShouldPersistTaps="handled">
              <Text className="mb-1.5 text-xs font-bold text-text">Customer Name *</Text>
              <TextInput value={newReview.user_name} onChangeText={(user_name) => setNewReview((current) => ({ ...current, user_name }))} placeholder="Customer name" placeholderTextColor={colors.muted} className="h-12 rounded-xl border border-border px-4 text-sm text-text" />
              <Text className="mb-1.5 mt-4 text-xs font-bold text-text">Select product</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                {products.map((product) => (
                  <Pressable key={product.id} onPress={() => setNewReview((current) => ({ ...current, product_id: String(product.id), product_name: product.name || '' }))} className={`mr-2 rounded-lg border px-3 py-2 ${String(newReview.product_id) === String(product.id) ? 'border-primary bg-primary' : 'border-border bg-surface'}`}>
                    <Text numberOfLines={1} className={`max-w-40 text-[10px] font-bold ${String(newReview.product_id) === String(product.id) ? 'text-surface' : 'text-muted'}`}>{product.name}</Text>
                  </Pressable>
                ))}
              </ScrollView>
              <Text className="mb-1.5 mt-4 text-xs font-bold text-text">Rating</Text>
              <View className="flex-row gap-2">
                {[1, 2, 3, 4, 5].map((rating) => (
                  <Pressable key={rating} onPress={() => setNewReview((current) => ({ ...current, rating }))}>
                    <StarIcon color={rating <= newReview.rating ? '#D4A017' : colors.border} fill={rating <= newReview.rating ? '#D4A017' : 'transparent'} size={26} />
                  </Pressable>
                ))}
              </View>
              <Text className="mb-1.5 mt-4 text-xs font-bold text-text">Review comment *</Text>
              <TextInput value={newReview.comment} onChangeText={(comment) => setNewReview((current) => ({ ...current, comment }))} multiline textAlignVertical="top" placeholder="Customer feedback..." placeholderTextColor={colors.muted} className="min-h-24 rounded-xl border border-border px-4 py-3 text-sm text-text" />
              <Pressable onPress={uploadReviewImage} disabled={imageUploading} className="mt-4 h-28 items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed border-border bg-background">
                {newReview.review_image ? <Image source={{ uri: resolveReviewImage(newReview.review_image) }} resizeMode="cover" className="h-full w-full" /> : (
                  <>
                    <UploadIcon color={colors.primary} size={22} />
                    <Text className="mt-2 text-xs font-bold text-text">{imageUploading ? 'Uploading...' : 'Upload review image'}</Text>
                  </>
                )}
              </Pressable>
            </ScrollView>
            <View className="flex-row justify-end gap-2 border-t border-border px-5 py-4">
              <Pressable disabled={submitting || imageUploading} onPress={() => setAddVisible(false)} className="h-11 justify-center rounded-xl border border-border px-4"><Text className="text-sm font-bold text-text">Cancel</Text></Pressable>
              <Pressable disabled={submitting || imageUploading} onPress={submitReview} className="h-11 justify-center rounded-xl bg-primary px-5"><Text className="text-sm font-bold text-surface">{submitting ? 'Creating...' : 'Create Review'}</Text></Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
        </View>
      </ScrollView>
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
