import { API_BASE_URL } from '../../api';

export function getProductId(product) {
  return product?.id ?? product?.product_id ?? product?.productId ?? product?.name;
}

export function getProductPrice(product) {
  const price = [
    product?.final_selling_price,
    product?.offer_price,
    product?.selling_price,
    product?.offerPrice,
    product?.sellingPrice,
    product?.mrp,
    product?.price,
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

export function parseProductOptions(value) {
  if (Array.isArray(value)) return value;
  if (typeof value !== 'string' || !value.trim()) return [];

  try {
    const parsed = JSON.parse(value);
    if (Array.isArray(parsed)) return parsed;
    if (parsed && typeof parsed === 'object') return [parsed];
    if (typeof parsed === 'string') return [parsed];
  } catch {
    return value
      .split(',')
      .map(option => option.trim())
      .filter(Boolean);
  }

  return [];
}

export function getProductVariants(product) {
  const storedVariants = parseProductOptions(product?.variants).filter(
    variant => variant && typeof variant === 'object',
  );
  if (storedVariants.length) return storedVariants;

  const colors =
    [product?.selectedColors, product?.colors, product?.color]
      .map(parseProductOptions)
      .find(options => options.length) || [];
  const variants = colors.flatMap(color => {
    if (typeof color === 'string') {
      return color
        .split(',')
        .map(name => name.trim())
        .filter(Boolean)
        .map(name => ({ colorName: name, color: name }));
    }
    if (color && typeof color === 'object') {
      return [
        {
          ...color,
          colorName: color.colorName || color.name || color.color || 'Color',
        },
      ];
    }
    return [];
  });

  return variants.length
    ? variants
    : [{ colorName: 'Default', color: 'Default' }];
}

export function getProductSizes(variant, product) {
  const variantSizes = [
    ...parseProductOptions(variant?.selectedSizes),
    ...parseProductOptions(variant?.sizes),
    ...Object.keys(variant?.sizesStock || {}),
  ];
  const productSizes = [
    ...parseProductOptions(product?.available_sizes),
    ...parseProductOptions(product?.selectedSizes),
    ...parseProductOptions(product?.sizes),
  ];
  const sizes = variantSizes.length ? variantSizes : productSizes;
  return [...new Set((sizes.length ? sizes : ['Free Size']).map(String))];
}

export function getVariantAvailableStock(product, variant, size) {
  const sizesStock = variant?.sizesStock;
  const normalizedSize = String(size ?? '').trim().toLowerCase();
  const matchingSize =
    sizesStock && typeof sizesStock === 'object' && !Array.isArray(sizesStock)
      ? Object.entries(sizesStock).find(
          ([key]) => key.trim().toLowerCase() === normalizedSize,
        )?.[1]
      : undefined;
  const selectedStock =
    matchingSize ??
    variant?.total_stock ??
    variant?.stock ??
    product?.total_stock ??
    product?.stock;

  if (selectedStock === null || selectedStock === undefined || selectedStock === '') {
    return null;
  }

  const available = Number(selectedStock);
  if (!Number.isSafeInteger(available) || available <= 0) return 0;

  const totalStockValue = product?.total_stock ?? product?.stock;
  if (totalStockValue === null || totalStockValue === undefined || totalStockValue === '') {
    return available;
  }

  const totalStock = Number(totalStockValue);
  return Number.isSafeInteger(totalStock) && totalStock >= 0
    ? Math.min(available, totalStock)
    : available;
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

function resolveImageUri(image) {
  const source =
    typeof image === 'string'
      ? image
      : image?.url || image?.path || image?.src;
  if (typeof source !== 'string' || !source.trim()) return null;
  if (/^(https?:|data:|file:|content:)/i.test(source)) return source;

  const origin = API_BASE_URL.replace(/\/api\/?$/i, '');
  return `${origin}/${source.replace(/^\/+/, '')}`;
}

export function getProductImageUris(product, variant) {
  const variantImages = parseImages(variant?.images);
  const productImages = parseImages(product?.images);
  const images = variantImages.length ? variantImages : productImages;
  const resolved = images.map(resolveImageUri).filter(Boolean);
  if (resolved.length) return [...new Set(resolved)];

  const fallback = resolveImageUri(product?.image);
  return fallback ? [fallback] : [];
}

export function getProductImageUri(product, variant) {
  const variantImage = parseImages(variant?.images)[0];
  if (variantImage) return resolveImageUri(variantImage);

  const productImage = resolveImageUri(product?.image);
  return productImage || getProductImageUris(product)[0] || null;
}

export function getProductDescription(product) {
  const description =
    product?.full_description ||
    (product?.description && typeof product.description === 'object'
      ? product.description.about
      : product?.description);
  return typeof description === 'string' ? description.trim() : '';
}

export function getProductCategories(products) {
  return [...new Set(
    products
      .map((product) => String(product?.category || '').trim())
      .filter(Boolean),
  )];
}
