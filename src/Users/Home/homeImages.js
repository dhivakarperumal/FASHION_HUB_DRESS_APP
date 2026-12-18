import { API_BASE_URL } from '../../api';

export function getHomeImageUri(image) {
  const imagePath =
    typeof image === 'string'
      ? image.trim()
      : image?.url || image?.path || image?.src || '';

  if (!imagePath) return null;
  if (/^(https?:|data:|file:|content:)/i.test(imagePath)) return imagePath;

  const origin = API_BASE_URL.replace(/\/api\/?$/i, '');
  return `${origin}/${imagePath.replace(/^\/+/, '')}`;
}

export function getCategoryImage(category) {
  const images = category?.images;
  const firstImage = Array.isArray(images) ? images[0] : images;
  return getHomeImageUri(firstImage);
}
