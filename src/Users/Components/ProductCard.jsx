import React, { useId, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Svg, {
  Circle,
  ClipPath,
  Defs,
  LinearGradient,
  Path,
  Polygon,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';
import EyeIcon from 'lucide-react-native/icons/eye';
import HeartIcon from 'lucide-react-native/icons/heart';
import ShirtIcon from 'lucide-react-native/icons/shirt';
import ShoppingCartIcon from 'lucide-react-native/icons/shopping-cart';
import ProductQuickView from './ProductQuickView';
import { colors } from '../../theme/colors';
import {
  formatPrice,
  getAvailableStock,
  getProductImageUri,
  getProductPrice,
} from '../utils/catalog';

const CARD_RADIUS = 20;
const SERIF_FONT = Platform.select({ ios: 'Georgia', android: 'serif' });
const STAR_POINTS =
  '12,2.2 14.9,8.1 21.4,9.0 16.7,13.6 17.8,20.0 12,16.9 6.2,20.0 7.3,13.6 2.6,9.0 9.1,8.1';

function sanitizeId(value) {
  return String(value || 'pc').replace(/[^a-zA-Z0-9_-]/g, '');
}

function getReviewCount(product) {
  const raw =
    product?.total_reviews ??
    product?.review_count ??
    product?.reviews_count ??
    product?.numReviews ??
    product?.totalReviews;
  const count = Number(raw);
  return Number.isFinite(count) && count > 0 ? Math.round(count) : 0;
}

function formatCompactCount(value) {
  if (value >= 1000000) {
    return `${(value / 1000000).toFixed(1).replace(/\.0$/, '')}M`;
  }
  if (value >= 1000) {
    return `${(value / 1000).toFixed(1).replace(/\.0$/, '')}k`;
  }
  return String(value);
}

function SparkleGlint({ size = 14, style, idSuffix }) {
  const glowId = `sp_${idSuffix}`;
  return (
    <View style={[styles.sparkleWrap, style]} pointerEvents="none">
      <Svg width={size} height={size} viewBox="0 0 24 24">
        <Defs>
          <RadialGradient id={glowId} cx="50%" cy="50%" r="50%">
            <Stop offset="0%" stopColor="#FFFFFF" stopOpacity="1" />
            <Stop offset="35%" stopColor="#FFF2B8" stopOpacity="0.9" />
            <Stop offset="100%" stopColor="#E6B84C" stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Circle cx="12" cy="12" r="9" fill={`url(#${glowId})`} />
        <Path
          d="M12 1 L13.4 10.6 L23 12 L13.4 13.4 L12 23 L10.6 13.4 L1 12 L10.6 10.6 Z"
          fill="#FFFDF2"
        />
      </Svg>
    </View>
  );
}

function CategoryRibbon({ label, uid }) {
  const [size, setSize] = useState({ width: 108, height: 22 });
  const w = Math.max(size.width, 52);
  const h = Math.max(size.height, 20);
  const r = h / 2;
  const bgId = `${uid}_ribBg`;
  const goldId = `${uid}_ribGold`;
  const foldId = `${uid}_ribFold`;

  const ribbonPath = `M 0 7 Q 0.5 0.5 8 0 L ${w - 1} 0 L ${w - 1} ${Math.max(
    0,
    h - r,
  )} Q ${w - 1} ${h - 1} ${w - r} ${h - 1} L 0 ${h - 1} Z`;

  return (
    <View style={styles.ribbonContainer} pointerEvents="none">
      {/* Subtle 3D curled ribbon tail beneath the left edge */}
      <Svg
        width={10}
        height={10}
        viewBox="0 0 10 10"
        style={styles.ribbonFold}
      >
        <Defs>
          <LinearGradient id={foldId} x1="0%" y1="0%" x2="100%" y2="100%">
            <Stop offset="0%" stopColor="#3B031C" />
            <Stop offset="100%" stopColor="#1B000C" />
          </LinearGradient>
        </Defs>
        <Path d="M 0 0 L 6 0 L 6 8 C 3 7.5 0.5 5 0 0 Z" fill={`url(#${foldId})`} />
      </Svg>

      <View
        onLayout={event => {
          const { width, height } = event.nativeEvent.layout;
          if (
            width > 0 &&
            height > 0 &&
            (Math.abs(width - size.width) > 1 ||
              Math.abs(height - size.height) > 1)
          ) {
            setSize({ width, height });
          }
        }}
        style={styles.ribbonPill}
      >
        <Svg
          width={w}
          height={h}
          viewBox={`0 0 ${w} ${h}`}
          style={StyleSheet.absoluteFill}
        >
          <Defs>
            <LinearGradient id={bgId} x1="0%" y1="0%" x2="100%" y2="100%">
              <Stop offset="0%" stopColor="#6D113B" />
              <Stop offset="48%" stopColor="#4A0524" />
              <Stop offset="100%" stopColor="#2F0116" />
            </LinearGradient>
            <LinearGradient id={goldId} x1="0%" y1="0%" x2="100%" y2="100%">
              <Stop offset="0%" stopColor="#FBEAB6" />
              <Stop offset="45%" stopColor="#D19D40" />
              <Stop offset="80%" stopColor="#F6E09E" />
              <Stop offset="100%" stopColor="#AE7C2B" />
            </LinearGradient>
          </Defs>
          <Path d={ribbonPath} fill={`url(#${bgId})`} />
          <Path
            d={`M 0.8 7.5 Q 1 1 8 0.8 L ${w - 1.2} 0.8 L ${w - 1.2} ${Math.max(
              0.8,
              h - r,
            )} Q ${w - 1.2} ${h - 1.2} ${w - r} ${h - 1.2} L 0.8 ${h - 1.2}`}
            fill="none"
            stroke={`url(#${goldId})`}
            strokeWidth={1.3}
          />
        </Svg>
        <Text numberOfLines={1} style={styles.ribbonText}>
          {label}
        </Text>
      </View>

      <SparkleGlint
        size={13}
        idSuffix={`${uid}_ribSp`}
        style={styles.ribbonSparkle}
      />
    </View>
  );
}

function WishlistButton({
  isWishlisted,
  wishlistBusy,
  productName,
  onPress,
  uid,
}) {
  const ringId = `${uid}_wishGold`;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={
        wishlistBusy
          ? isWishlisted
            ? `Removing ${productName} from wishlist`
            : `Adding ${productName} to wishlist`
          : isWishlisted
            ? `Remove ${productName} from wishlist`
            : `Add ${productName} to wishlist`
      }
      accessibilityState={{
        selected: isWishlisted,
        busy: wishlistBusy,
        disabled: wishlistBusy,
      }}
      disabled={wishlistBusy}
      onPress={onPress}
      hitSlop={4}
      style={styles.wishlistBtn}
      className="active:scale-95"
    >
      <Svg
        width={32}
        height={32}
        viewBox="0 0 32 32"
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      >
        <Defs>
          <LinearGradient id={ringId} x1="0%" y1="0%" x2="100%" y2="100%">
            <Stop offset="0%" stopColor="#FBF0C7" />
            <Stop offset="38%" stopColor="#CFA049" />
            <Stop offset="70%" stopColor="#F5DFA0" />
            <Stop offset="100%" stopColor="#B88635" />
          </LinearGradient>
        </Defs>
        <Circle
          cx="16"
          cy="16"
          r="14.5"
          fill="#FFFFFF"
          stroke={`url(#${ringId})`}
          strokeWidth={1.6}
        />
        <Circle
          cx="16"
          cy="16"
          r="13"
          fill="none"
          stroke="#F6EAD2"
          strokeWidth={0.6}
        />
      </Svg>
      {wishlistBusy ? (
        <ActivityIndicator color="#5A0B30" size="small" />
      ) : (
        <HeartIcon
          color={isWishlisted ? '#6B0F39' : '#4A0A28'}
          fill={isWishlisted ? '#6B0F39' : 'transparent'}
          size={15}
          strokeWidth={2}
        />
      )}
    </Pressable>
  );
}

function DiscountBadge({ discount, uid }) {
  const outerGoldId = `${uid}_discGold`;
  const innerBgId = `${uid}_discBg`;
  const glossId = `${uid}_discGloss`;
  const size = 46;

  return (
    <View style={styles.discountWrap} pointerEvents="none">
      <Svg
        width={size}
        height={size}
        viewBox="0 0 56 56"
        style={StyleSheet.absoluteFill}
      >
        <Defs>
          <LinearGradient id={outerGoldId} x1="15%" y1="0%" x2="85%" y2="100%">
            <Stop offset="0%" stopColor="#FFF0B8" />
            <Stop offset="32%" stopColor="#D6A141" />
            <Stop offset="68%" stopColor="#F6E09D" />
            <Stop offset="100%" stopColor="#A87424" />
          </LinearGradient>
          <RadialGradient id={innerBgId} cx="42%" cy="28%" r="72%">
            <Stop offset="0%" stopColor="#7C1442" />
            <Stop offset="55%" stopColor="#4F0627" />
            <Stop offset="100%" stopColor="#2B0114" />
          </RadialGradient>
          <LinearGradient id={glossId} x1="0%" y1="0%" x2="0%" y2="100%">
            <Stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.28" />
            <Stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          </LinearGradient>
        </Defs>
        {/* Outer gleaming gold rim */}
        <Circle cx="28" cy="28" r="26.5" fill={`url(#${outerGoldId})`} />
        {/* Deep maroon inner rim */}
        <Circle cx="28" cy="28" r="24" fill="#3C031D" />
        {/* Rich burgundy gradient body */}
        <Circle cx="28" cy="28" r="22.5" fill={`url(#${innerBgId})`} />
        {/* Top subtle gloss */}
        <Path
          d="M 10 24 C 12 10, 44 10, 46 24 C 38 18, 18 18, 10 24 Z"
          fill={`url(#${glossId})`}
        />
        {/* Inner dashed gold stitching ring */}
        <Circle
          cx="28"
          cy="28"
          r="20.2"
          fill="none"
          stroke="#ECCB7B"
          strokeWidth={0.95}
          strokeDasharray="3.2,2.4"
          strokeOpacity="0.88"
        />
      </Svg>
      <Text style={styles.discountPercent}>{discount}%</Text>
      <Text style={styles.discountOff}>OFF</Text>
      <SparkleGlint
        size={13}
        idSuffix={`${uid}_discSp`}
        style={styles.discountSparkle}
      />
    </View>
  );
}

function GoldOrnamentDivider({ uid }) {
  const leftId = `${uid}_divL`;
  const rightId = `${uid}_divR`;
  const knotId = `${uid}_divK`;

  return (
    <View style={styles.dividerWrap} pointerEvents="none">
      <Svg
        width="100%"
        height={14}
        viewBox="0 0 180 18"
        preserveAspectRatio="xMidYMid meet"
      >
        <Defs>
          <LinearGradient id={leftId} x1="0%" y1="0%" x2="100%" y2="0%">
            <Stop offset="0%" stopColor="#D7A74C" stopOpacity="0" />
            <Stop offset="35%" stopColor="#D7A74C" stopOpacity="0.65" />
            <Stop offset="100%" stopColor="#C89337" stopOpacity="0.95" />
          </LinearGradient>
          <LinearGradient id={rightId} x1="0%" y1="0%" x2="100%" y2="0%">
            <Stop offset="0%" stopColor="#C89337" stopOpacity="0.95" />
            <Stop offset="65%" stopColor="#D7A74C" stopOpacity="0.65" />
            <Stop offset="100%" stopColor="#D7A74C" stopOpacity="0" />
          </LinearGradient>
          <LinearGradient id={knotId} x1="0%" y1="0%" x2="100%" y2="100%">
            <Stop offset="0%" stopColor="#EBC672" />
            <Stop offset="50%" stopColor="#C99438" />
            <Stop offset="100%" stopColor="#F0D082" />
          </LinearGradient>
        </Defs>
        {/* Left & right fading lines */}
        <Rect x="4" y="8.5" width="70" height="0.9" fill={`url(#${leftId})`} />
        <Rect x="106" y="8.5" width="70" height="0.9" fill={`url(#${rightId})`} />
        {/* Center ornamental 4-petal infinity/floral diamond motif */}
        <Path
          d="M 90 9 C 86.2 4.2, 80.4 4.2, 79 9 C 80.4 13.8, 86.2 13.8, 90 9 Z"
          fill="none"
          stroke={`url(#${knotId})`}
          strokeWidth={1.3}
        />
        <Path
          d="M 90 9 C 93.8 4.2, 99.6 4.2, 101 9 C 99.6 13.8, 93.8 13.8, 90 9 Z"
          fill="none"
          stroke={`url(#${knotId})`}
          strokeWidth={1.3}
        />
        <Path
          d="M 90 9 C 87.2 6.2, 87.2 3.2, 90 2.5 C 92.8 3.2, 92.8 6.2, 90 9 Z"
          fill="none"
          stroke={`url(#${knotId})`}
          strokeWidth={1.1}
        />
        <Path
          d="M 90 9 C 87.2 11.8, 87.2 14.8, 90 15.5 C 92.8 14.8, 92.8 11.8, 90 9 Z"
          fill="none"
          stroke={`url(#${knotId})`}
          strokeWidth={1.1}
        />
        <Circle cx="90" cy="9" r="1.4" fill="#D5A243" />
      </Svg>
    </View>
  );
}

function StarIconVector({ fillRatio = 0, size = 11, clipId }) {
  if (fillRatio >= 0.75) {
    return (
      <Svg width={size} height={size} viewBox="0 0 24 24">
        <Polygon
          points={STAR_POINTS}
          fill="#F5AF28"
          stroke="#E59A17"
          strokeWidth={0.8}
          strokeLinejoin="round"
        />
      </Svg>
    );
  }
  if (fillRatio >= 0.25) {
    return (
      <Svg width={size} height={size} viewBox="0 0 24 24">
        <Defs>
          <ClipPath id={clipId}>
            <Rect x="0" y="0" width="12" height="24" />
          </ClipPath>
        </Defs>
        <Polygon
          points={STAR_POINTS}
          fill="transparent"
          stroke="#C2A394"
          strokeWidth={1.6}
          strokeLinejoin="round"
        />
        <Polygon
          points={STAR_POINTS}
          fill="#F5AF28"
          stroke="#E59A17"
          strokeWidth={0.8}
          strokeLinejoin="round"
          clipPath={`url(#${clipId})`}
        />
      </Svg>
    );
  }
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Polygon
        points={STAR_POINTS}
        fill="transparent"
        stroke="#C2A394"
        strokeWidth={1.6}
        strokeLinejoin="round"
      />
    </Svg>
  );
}

function RatingBadge({ rating, reviewCount, uid }) {
  const hasRating = Number.isFinite(rating) && rating > 0;
  const clamped = hasRating ? Math.min(5, Math.max(0, rating)) : 0;

  return (
    <View style={styles.ratingPill}>
      <View style={styles.starsRow}>
        {[1, 2, 3, 4, 5].map(index => (
          <StarIconVector
            key={index}
            size={10.5}
            fillRatio={hasRating ? clamped - (index - 1) : 0}
            clipId={`${uid}_st_${index}`}
          />
        ))}
      </View>
      <Text style={styles.ratingScore}>
        {hasRating ? clamped.toFixed(1).replace(/\.0$/, '') : 'New'}
      </Text>
      {reviewCount > 0 ? (
        <Text style={styles.ratingCount}>({formatCompactCount(reviewCount)})</Text>
      ) : null}
    </View>
  );
}

function AddToCartPill({
  isOutOfStock,
  isAddingToCart,
  productName,
  onPress,
  uid,
}) {
  const [size, setSize] = useState({ width: 108, height: 34 });
  const w = Math.max(size.width, 40);
  const h = Math.max(size.height, 32);
  const r = h / 2;
  const bgId = isOutOfStock ? `${uid}_atcBgOff` : `${uid}_atcBgOn`;
  const rimId = isOutOfStock ? `${uid}_atcRimOff` : `${uid}_atcRimOn`;
  const glossId = `${uid}_atcGloss`;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Add ${productName} to cart`}
      accessibilityState={{
        disabled: isOutOfStock || isAddingToCart,
        busy: isAddingToCart,
      }}
      disabled={isOutOfStock || isAddingToCart}
      onPress={onPress}
      onLayout={event => {
        const { width, height } = event.nativeEvent.layout;
        if (
          width > 0 &&
          height > 0 &&
          (Math.abs(width - size.width) > 1 ||
            Math.abs(height - size.height) > 1)
        ) {
          setSize({ width, height });
        }
      }}
      style={[
        styles.addToCartBtn,
        isOutOfStock && styles.addToCartDisabled,
        isAddingToCart && styles.opacityBusy,
      ]}
      className="active:opacity-90"
    >
      <Svg
        width={w}
        height={h}
        viewBox={`0 0 ${w} ${h}`}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      >
        <Defs>
          {isOutOfStock ? (
            <LinearGradient id={bgId} x1="0%" y1="0%" x2="0%" y2="100%">
              <Stop offset="0%" stopColor="#ECE3DF" />
              <Stop offset="100%" stopColor="#D8CAC3" />
            </LinearGradient>
          ) : (
            <LinearGradient id={bgId} x1="0%" y1="0%" x2="0%" y2="100%">
              <Stop offset="0%" stopColor={colors['primary-light']} />
              <Stop offset="45%" stopColor={colors.primary} />
              <Stop offset="100%" stopColor={colors['primary-dark']} />
            </LinearGradient>
          )}
          {isOutOfStock ? (
            <LinearGradient id={rimId} x1="0%" y1="0%" x2="100%" y2="100%">
              <Stop offset="0%" stopColor="#D6C7C0" />
              <Stop offset="100%" stopColor="#BCA9A0" />
            </LinearGradient>
          ) : (
            <LinearGradient id={rimId} x1="0%" y1="0%" x2="100%" y2="100%">
              <Stop offset="0%" stopColor="#FFF0BA" />
              <Stop offset="30%" stopColor={colors.secondary} />
              <Stop offset="65%" stopColor={colors['secondary-light']} />
              <Stop offset="100%" stopColor={colors['secondary-dark']} />
            </LinearGradient>
          )}
          <LinearGradient id={glossId} x1="0%" y1="0%" x2="0%" y2="100%">
            <Stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.22" />
            <Stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          </LinearGradient>
        </Defs>
        {/* Solid fallback pill so background is never transparent */}
        <Rect
          x="1"
          y="1"
          width={w - 2}
          height={h - 2}
          rx={r - 1}
          ry={r - 1}
          fill={isOutOfStock ? '#E2D6D0' : colors.primary}
        />
        {/* Outer glossy pill with metallic gold rim */}
        <Rect
          x="1"
          y="1"
          width={w - 2}
          height={h - 2}
          rx={r - 1}
          ry={r - 1}
          fill={`url(#${bgId})`}
          stroke={`url(#${rimId})`}
          strokeWidth={1.8}
        />
        {/* Inner top gloss sheen */}
        {!isOutOfStock ? (
          <Rect
            x="5"
            y="2.8"
            width={Math.max(0, w - 10)}
            height={h * 0.36}
            rx={r * 0.45}
            ry={r * 0.45}
            fill={`url(#${glossId})`}
          />
        ) : null}
      </Svg>

      {isAddingToCart ? (
        <ActivityIndicator color="#FFFFFF" size="small" />
      ) : (
        <ShoppingCartIcon
          color={isOutOfStock ? '#7E6E75' : '#FFFFFF'}
          size={12.5}
          strokeWidth={2.2}
        />
      )}
      <Text
        numberOfLines={1}
        style={[
          styles.addToCartText,
          isOutOfStock && styles.addToCartTextDisabled,
        ]}
      >
        {isOutOfStock
          ? 'Unavailable'
          : isAddingToCart
            ? 'Adding…'
            : 'Add to Cart'}
      </Text>

      {!isOutOfStock ? (
        <SparkleGlint
          size={12}
          idSuffix={`${uid}_atcSp`}
          style={styles.atcSparkle}
        />
      ) : null}
    </Pressable>
  );
}

function QuickViewButton({ productName, onPress, uid }) {
  const bgId = `${uid}_qvBg`;
  const rimId = `${uid}_qvRim`;
  const glossId = `${uid}_qvGloss`;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Quick view ${productName}`}
      onPress={onPress}
      hitSlop={3}
      style={styles.quickViewBtn}
      className="active:opacity-90"
    >
      <Svg
        width={34}
        height={34}
        viewBox="0 0 34 34"
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      >
        <Defs>
          <LinearGradient id={bgId} x1="0%" y1="0%" x2="0%" y2="100%">
            <Stop offset="0%" stopColor={colors.surface} />
            <Stop offset="55%" stopColor={colors.background} />
            <Stop offset="100%" stopColor="#F5E9DE" />
          </LinearGradient>
          <LinearGradient id={rimId} x1="0%" y1="0%" x2="100%" y2="100%">
            <Stop offset="0%" stopColor="#FFF0BA" />
            <Stop offset="34%" stopColor={colors.secondary} />
            <Stop offset="68%" stopColor={colors['secondary-light']} />
            <Stop offset="100%" stopColor={colors['secondary-dark']} />
          </LinearGradient>
          <LinearGradient id={glossId} x1="0%" y1="0%" x2="0%" y2="100%">
            <Stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.65" />
            <Stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          </LinearGradient>
        </Defs>
        <Circle cx="17" cy="17" r="15.8" fill={colors.background} />
        <Circle
          cx="17"
          cy="17"
          r="15.8"
          fill={`url(#${bgId})`}
          stroke={`url(#${rimId})`}
          strokeWidth={1.8}
        />
        <Path
          d="M 6 14 C 8 6, 26 6, 28 14 C 23 10.5, 11 10.5, 6 14 Z"
          fill={`url(#${glossId})`}
        />
      </Svg>
      <EyeIcon color={colors['primary-dark']} size={14.5} strokeWidth={2.1} />
    </Pressable>
  );
}

export default function ProductCard({
  product,
  onAddToCart,
  onBuyNow,
  onOpenProduct,
  onToggleWishlist,
  isWishlisted = false,
  isWishlistPending = false,
  isAddingToCart = false,
  isDuplicate = false,
  style,
}) {
  const rawUid = useId();
  const uid = sanitizeId(rawUid);
  const [imageFailed, setImageFailed] = useState(false);
  const [quickViewVisible, setQuickViewVisible] = useState(false);
  const [localWishlistPending, setLocalWishlistPending] = useState(false);
  const [cardSize, setCardSize] = useState({ width: 0, height: 0 });

  const wishlistBusy = isWishlistPending || localWishlistPending;
  const imageUri = getProductImageUri(product);
  const stock = getAvailableStock(product);
  const isOutOfStock = stock !== null && stock <= 0;
  const price = getProductPrice(product);
  const mrp = Number(product?.mrp) || 0;
  const discount =
    mrp > price && mrp > 0 ? Math.round(((mrp - price) / mrp) * 100) : 0;
  const rating = Number(product?.rating ?? product?.ratings);
  const reviewCount = getReviewCount(product);
  const productName = product?.name || 'Fashion item';

  const handleToggleWishlist = async () => {
    if (!onToggleWishlist || wishlistBusy) return;
    setLocalWishlistPending(true);
    try {
      await onToggleWishlist(product);
    } finally {
      setLocalWishlistPending(false);
    }
  };

  const borderGradId = `${uid}_borderGold`;
  const waveGradId = `${uid}_waveGold`;
  const cardBgId = `${uid}_cardBg`;

  return (
    <View
      style={[styles.cardShadow, style]}
      accessibilityElementsHidden={isDuplicate}
      importantForAccessibility={
        isDuplicate ? 'no-hide-descendants' : 'auto'
      }
      onLayout={event => {
        const { width, height } = event.nativeEvent.layout;
        if (
          width > 0 &&
          height > 0 &&
          (Math.abs(width - cardSize.width) > 1 ||
            Math.abs(height - cardSize.height) > 1)
        ) {
          setCardSize({ width, height });
        }
      }}
    >
      <View style={styles.cardInner}>
        {/* Subtle ivory-to-blush background gradient */}
        <Svg
          width="100%"
          height="100%"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          style={StyleSheet.absoluteFill}
          pointerEvents="none"
        >
          <Defs>
            <LinearGradient id={cardBgId} x1="0%" y1="58%" x2="0%" y2="100%">
              <Stop offset="0%" stopColor="#FFFFFF" />
              <Stop offset="55%" stopColor="#FFF9F4" />
              <Stop offset="100%" stopColor="#FAF0E8" />
            </LinearGradient>
          </Defs>
          <Rect x="0" y="0" width="100" height="100" fill={`url(#${cardBgId})`} />
        </Svg>

        {/* Top Image Section with sweeping curved gold wave */}
        <View style={styles.imageSection}>
          <View style={styles.imageClip}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`View ${productName} details`}
              onPress={() => onOpenProduct?.(product)}
              style={styles.imagePressable}
            >
              {imageUri && !imageFailed ? (
                <Image
                  source={{ uri: imageUri }}
                  style={styles.image}
                  resizeMode="cover"
                  onError={() => setImageFailed(true)}
                  accessible
                  accessibilityLabel={productName}
                />
              ) : (
                <View style={styles.imageFallback}>
                  <ShirtIcon color="#8C4866" size={32} strokeWidth={1.5} />
                  <Text style={styles.fallbackText}>Fashion Hub</Text>
                </View>
              )}
            </Pressable>

            {wishlistBusy ? (
              <View style={styles.wishlistStatusWrap} pointerEvents="none">
                <View style={styles.wishlistStatusPill}>
                  <ActivityIndicator color="#FFFFFF" size="small" />
                  <Text numberOfLines={1} style={styles.wishlistStatusText}>
                    {isWishlisted ? 'Removing…' : 'Saving…'}
                  </Text>
                </View>
              </View>
            ) : null}
          </View>

          {/* Sweeping concave cream wave with gleaming gold rim */}
          <View style={styles.waveWrap} pointerEvents="none">
            <Svg
              width="100%"
              height={38}
              viewBox="0 0 200 40"
              preserveAspectRatio="none"
            >
              <Defs>
                <LinearGradient
                  id={waveGradId}
                  x1="0%"
                  y1="0%"
                  x2="100%"
                  y2="0%"
                >
                  <Stop offset="0%" stopColor="#B8832E" />
                  <Stop offset="26%" stopColor="#F8E4A4" />
                  <Stop offset="52%" stopColor="#D19D40" />
                  <Stop offset="78%" stopColor="#FBEAB7" />
                  <Stop offset="100%" stopColor="#B5802C" />
                </LinearGradient>
              </Defs>
              {/* Soft shadow just above wave on the photo edge */}
              <Path
                d="M 0 18.5 C 40 34.5, 112 41, 200 4.5"
                fill="none"
                stroke="#2A120A"
                strokeOpacity="0.16"
                strokeWidth={4}
              />
              {/* Warm ivory fill joining seamlessly into content section */}
              <Path
                d="M 0 19 C 40 35, 112 41.5, 200 5 L 200 40 L 0 40 Z"
                fill="#FFFFFF"
              />
              {/* Metallic gold curved border */}
              <Path
                d="M -2 18.5 C 40 35, 112 41.5, 202 4.5"
                fill="none"
                stroke={`url(#${waveGradId})`}
                strokeWidth={2.4}
              />
            </Svg>
          </View>

          {/* Overlapping Discount Medallion */}
          {discount > 0 ? (
            <DiscountBadge discount={discount} uid={uid} />
          ) : null}
        </View>

        {/* Bottom Content Section */}
        <View style={styles.contentSection}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`View ${productName} details`}
            onPress={() => onOpenProduct?.(product)}
            style={styles.titlePressable}
          >
            <Text numberOfLines={1} ellipsizeMode="tail" style={styles.title}>
              {productName}
            </Text>
          </Pressable>

          <GoldOrnamentDivider uid={uid} />

          <RatingBadge rating={rating} reviewCount={reviewCount} uid={uid} />

          <View style={styles.priceRow}>
            <Text numberOfLines={1} style={styles.priceText}>
              {formatPrice(price)}
            </Text>
            {discount > 0 ? (
              <Text numberOfLines={1} style={styles.mrpText}>
                {formatPrice(mrp)}
              </Text>
            ) : null}
          </View>

          <View style={styles.actionRow}>
            <AddToCartPill
              isOutOfStock={isOutOfStock}
              isAddingToCart={isAddingToCart}
              productName={productName}
              onPress={() => setQuickViewVisible(true)}
              uid={uid}
            />
            <QuickViewButton
              productName={productName}
              onPress={() => setQuickViewVisible(true)}
              uid={uid}
            />
          </View>
        </View>
      </View>

      {/* Outer Metallic Champagne-Gold Border Frame */}
      {cardSize.width > 0 && cardSize.height > 0 ? (
        <Svg
          width={cardSize.width}
          height={cardSize.height}
          viewBox={`0 0 ${cardSize.width} ${cardSize.height}`}
          style={StyleSheet.absoluteFill}
          pointerEvents="none"
        >
          <Defs>
            <LinearGradient
              id={borderGradId}
              x1="0%"
              y1="0%"
              x2="100%"
              y2="100%"
            >
              <Stop offset="0%" stopColor="#E6C374" />
              <Stop offset="30%" stopColor="#C89B4D" />
              <Stop offset="62%" stopColor="#F2DFAC" />
              <Stop offset="100%" stopColor="#DEBE84" />
            </LinearGradient>
          </Defs>
          <Rect
            x={0.9}
            y={0.9}
            width={Math.max(1, cardSize.width - 1.8)}
            height={Math.max(1, cardSize.height - 1.8)}
            rx={CARD_RADIUS - 0.9}
            ry={CARD_RADIUS - 0.9}
            fill="none"
            stroke={`url(#${borderGradId})`}
            strokeWidth={1.8}
          />
        </Svg>
      ) : null}

      {/* Top-Left Category Ribbon Banner */}
      {product?.category ? (
        <CategoryRibbon label={String(product.category)} uid={uid} />
      ) : null}

      {/* Top-Right Wishlist Button */}
      {onToggleWishlist ? (
        <WishlistButton
          isWishlisted={isWishlisted}
          wishlistBusy={wishlistBusy}
          productName={productName}
          onPress={handleToggleWishlist}
          uid={uid}
        />
      ) : null}

      {quickViewVisible ? (
        <ProductQuickView
          visible
          product={product}
          onClose={() => setQuickViewVisible(false)}
          onOpenProduct={onOpenProduct}
          onAddToCart={onAddToCart}
          onBuyNow={onBuyNow}
          isAddingToCart={isAddingToCart}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  cardShadow: {
    position: 'relative',
    borderRadius: CARD_RADIUS,
    backgroundColor: '#FFFFFF',
    shadowColor: '#7A543E',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.14,
    shadowRadius: 10,
    elevation: 4,
  },
  cardInner: {
    borderRadius: CARD_RADIUS,
    overflow: 'hidden',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5CFA4',
  },
  imageSection: {
    position: 'relative',
    width: '100%',
    aspectRatio: 0.94,
    backgroundColor: '#EFE3D6',
  },
  imageClip: {
    flex: 1,
    overflow: 'hidden',
  },
  imagePressable: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  imageFallback: {
    flex: 1,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F3E7DC',
  },
  fallbackText: {
    marginTop: 6,
    fontSize: 10,
    fontWeight: '600',
    color: '#7E6B64',
    letterSpacing: 0.3,
  },
  waveWrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: -1,
    height: 38,
  },
  wishlistStatusWrap: {
    position: 'absolute',
    bottom: 24,
    left: 8,
    right: 8,
    alignItems: 'center',
  },
  wishlistStatusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(65, 9, 34, 0.92)',
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  wishlistStatusText: {
    fontSize: 9,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  ribbonContainer: {
    position: 'absolute',
    top: 10,
    left: 0,
    maxWidth: '68%',
    zIndex: 6,
  },
  ribbonFold: {
    position: 'absolute',
    bottom: -7,
    left: 0,
  },
  ribbonPill: {
    paddingLeft: 8,
    paddingRight: 11,
    paddingVertical: 4,
    justifyContent: 'center',
  },
  ribbonText: {
    fontSize: 7.5,
    fontWeight: '700',
    color: '#FFFFFF',
    textTransform: 'uppercase',
    letterSpacing: 0.45,
    includeFontPadding: false,
  },
  ribbonSparkle: {
    position: 'absolute',
    top: -6,
    left: 3,
  },
  wishlistBtn: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    shadowColor: '#5B3A26',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.16,
    shadowRadius: 4,
    elevation: 4,
    zIndex: 6,
  },
  discountWrap: {
    position: 'absolute',
    left: 8,
    bottom: 2,
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#3D0720',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.28,
    shadowRadius: 5,
    elevation: 5,
    zIndex: 5,
  },
  discountPercent: {
    fontSize: 12.5,
    fontWeight: '800',
    color: '#FFFFFF',
    lineHeight: 14,
    includeFontPadding: false,
  },
  discountOff: {
    fontSize: 7,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: 0.5,
    lineHeight: 8.5,
    includeFontPadding: false,
  },
  discountSparkle: {
    position: 'absolute',
    top: -3,
    left: 3,
  },
  contentSection: {
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingTop: 2,
    paddingBottom: 10,
  },
  titlePressable: {
    width: '100%',
    alignItems: 'center',
  },
  title: {
    fontFamily: SERIF_FONT,
    fontSize: 13,
    fontWeight: '700',
    color: '#4A0A28',
    textAlign: 'center',
    lineHeight: 17,
    includeFontPadding: false,
  },
  dividerWrap: {
    width: '86%',
    height: 14,
    marginTop: 2,
    marginBottom: 4,
    justifyContent: 'center',
    alignItems: 'center',
  },
  ratingPill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3.5,
    borderRadius: 999,
    backgroundColor: '#F9ECDF',
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  starsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 1.5,
  },
  ratingScore: {
    fontSize: 10,
    fontWeight: '800',
    color: '#4A0A28',
    marginLeft: 1,
    includeFontPadding: false,
  },
  ratingCount: {
    fontSize: 9,
    fontWeight: '600',
    color: '#6C5D64',
    includeFontPadding: false,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'center',
    gap: 6,
    marginTop: 6,
    marginBottom: 8,
  },
  priceText: {
    fontSize: 16.5,
    fontWeight: '800',
    color: '#4A0A28',
    letterSpacing: -0.2,
    includeFontPadding: false,
  },
  mrpText: {
    fontSize: 11,
    fontWeight: '500',
    color: '#787175',
    textDecorationLine: 'line-through',
    includeFontPadding: false,
  },
  actionRow: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  addToCartBtn: {
    position: 'relative',
    flex: 1,
    height: 34,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4.5,
    borderRadius: 999,
    paddingHorizontal: 8,
    backgroundColor: colors.primary,
    shadowColor: colors['primary-dark'],
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.24,
    shadowRadius: 5,
    elevation: 3,
  },
  addToCartDisabled: {
    backgroundColor: '#E2D6D0',
    shadowOpacity: 0.08,
    elevation: 1,
  },
  opacityBusy: {
    opacity: 0.85,
  },
  addToCartText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: 0.1,
    includeFontPadding: false,
  },
  addToCartTextDisabled: {
    color: '#7E6E75',
  },
  atcSparkle: {
    position: 'absolute',
    top: -4,
    left: 10,
  },
  quickViewBtn: {
    position: 'relative',
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
    shadowColor: '#5B3A26',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.16,
    shadowRadius: 4,
    elevation: 3,
  },
  sparkleWrap: {
    position: 'absolute',
  },
});
