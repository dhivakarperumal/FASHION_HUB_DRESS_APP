const cache = new Map();

export const CACHE_KEYS = {
  PRODUCTS: 'products:public',
  HOME_SECTIONS: 'home:sections',
  HOME_BANNERS_HERO: 'home:banners:hero',
  HOME_BANNERS_OFFER: 'home:banners:offer',
  HOME_CATEGORIES: 'home:categories',
  HOME_REVIEWS: 'home:reviews',
  CHECKOUT_PRICING: 'checkout:pricing',
};

export function wishlistCacheKey(userId) {
  return `wishlist:${String(userId ?? '')}`;
}

export function productDetailCacheKey(productId) {
  return `product:${String(productId ?? '')}`;
}

export function productReviewsCacheKey(productId) {
  return `product-reviews:${String(productId ?? '')}`;
}

export function profileMeCacheKey(userId) {
  return `account:profile:${String(userId ?? 'me')}`;
}

export function ordersMyCacheKey(userId) {
  return `account:orders:${String(userId ?? 'me')}`;
}

export function addressesCacheKey(userId) {
  return `account:addresses:${String(userId ?? 'me')}`;
}

export function hasCachedData(key) {
  return cache.has(key);
}

export function getCachedData(key) {
  return cache.has(key) ? cache.get(key) : undefined;
}

export function setCachedData(key, value) {
  cache.set(key, value);
  return value;
}

export function deleteCachedData(key) {
  cache.delete(key);
}

export function clearScreenCache() {
  cache.clear();
}
