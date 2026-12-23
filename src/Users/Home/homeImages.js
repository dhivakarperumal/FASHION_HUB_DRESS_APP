import { resolveImageUrl } from '../utils/imageUrl';

export function getHomeImageUri(image) {
  return resolveImageUrl(image);
}

export function getCategoryImage(category) {
  const images = category?.images;
  const firstImage = Array.isArray(images) ? images[0] : images;
  return getHomeImageUri(firstImage);
}
