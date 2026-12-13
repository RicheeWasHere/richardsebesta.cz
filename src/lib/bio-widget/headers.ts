export const IMAGE_CACHE_HEADERS: Record<string, string> = {
  'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
  'CDN-Cache-Control': 'no-store',
  'Cloudflare-CDN-Cache-Control': 'no-store',
  Pragma: 'no-cache',
  Expires: '0',
  'Cross-Origin-Resource-Policy': 'cross-origin',
};

export function widgetImageHeaders(contentType: 'image/webp' | 'image/gif'): HeadersInit {
  return {
    'Content-Type': contentType,
    ...IMAGE_CACHE_HEADERS,
  };
}
