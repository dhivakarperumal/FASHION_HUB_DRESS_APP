import { API_BASE_URL } from '../../api';

export function getProductId(product) {
  return product?.id ?? product?.product_id ?? product?.productId ?? product?.name;
}

export function getProductPrice(product) {
  const price = [
    product?.offerPrice,
    product?.offer_price,
    product?.selling_price,
    product?.sellingPrice,
    product?.mrp,
  ]
    .map(Number)
    .find((value) => Number.isFinite(value) && value > 0);

  return price || 0;
}

export function getAvailableStock(product) {
  const rawStock = product?.total_stock ?? product?.stock;
  if (rawStock === null || rawStock === undefined || rawStock === '') return null;

  const stock = Number(rawStock);
  return Number.isFinite(stock) ? Math.max(0, stock) : null;
}

export function formatPrice(value) {
  return `₹${Number(value || 0).toLocaleString('en-IN', {
    maximumFractionDigits: 0,
  })}`;
}

function parseImages(images) {
  if (Array.isArray(images)) return images;
  if (typeof images !== 'string' || !images.trim()) return [];

  try {
    const parsed = JSON.parse(images);
    return Array.isArray(parsed) ? parsed : [parsed];
  } catch {
    return images.split(',').map((image) => image.trim()).filter(Boolean);
  }
}

export function getProductImageUri(product) {
  const firstImage = parseImages(product?.images)[0];
  const image =
    product?.image ||
    (typeof firstImage === 'string'
      ? firstImage
      : firstImage?.url || firstImage?.path || firstImage?.src);

  if (typeof image !== 'string' || !image.trim()) return null;
  if (/^(https?:|data:|file:|content:)/i.test(image)) return image;

  const origin = API_BASE_URL.replace(/\/api\/?$/i, '');
  return `${origin}/${image.replace(/^\/+/, '')}`;
}

export function getProductCategories(products) {
  return [...new Set(
    products
      .map((product) => String(product?.category || '').trim())
      .filter(Boolean),
  )];
}
