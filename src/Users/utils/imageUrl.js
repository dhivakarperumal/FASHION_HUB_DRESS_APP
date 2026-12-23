import { API_BASE_URL } from '../../api';

function getImageSource(image) {
  if (typeof image === 'string') return image.trim();

  return (
    image?.url ||
    image?.uri ||
    image?.path ||
    image?.src ||
    image?.image_url ||
    ''
  );
}

export function resolveImageUrl(image) {
  const source = getImageSource(image);
  if (typeof source !== 'string' || !source.trim()) return null;

  const normalizedSource = source.trim();
  if (/^\/\//.test(normalizedSource)) {
    return `https:${normalizedSource}`;
  }

  const apiOrigin = API_BASE_URL.replace(/\/api\/?$/i, '');
  const apiHost = apiOrigin
    .replace(/^https?:\/\//i, '')
    .split('/')[0]
    .toLowerCase();
  const httpHost = normalizedSource.match(/^http:\/\/([^/?#]+)/i)?.[1];

  if (httpHost && httpHost.toLowerCase() === apiHost) {
    return `https://${normalizedSource.slice('http://'.length)}`;
  }

  if (/^(https?:|data:|file:|content:|ph:|asset:|blob:)/i.test(normalizedSource)) {
    return normalizedSource;
  }

  return `${apiOrigin}/${normalizedSource.replace(/^\/+/, '')}`;
}
