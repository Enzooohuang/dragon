const normalizeBaseUrl = (base: string): string => base.replace(/\/+$/, '');

const joinUrl = (base: string, path: string): string => {
  const normalizedBase = normalizeBaseUrl(base);
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return `${normalizedBase}${normalizedPath}`;
};

export const API_BASE_URL =
  process.env.REACT_APP_API_BASE_URL ?? 'http://127.0.0.1:8000';

export const WS_BASE_URL =
  process.env.REACT_APP_WS_BASE_URL ?? 'ws://127.0.0.1:8000';

export const YJS_WS_BASE_URL =
  process.env.REACT_APP_YJS_WS_BASE_URL ?? `${normalizeBaseUrl(WS_BASE_URL)}/ws/yjs`;

export const YJS_SAFE_WS_ENABLED =
  (process.env.REACT_APP_YJS_SAFE_WS ?? '1') !== '0';

export const apiUrl = (path: string): string => joinUrl(API_BASE_URL, path);

export const wsUrl = (path: string): string => {
  const normalizedBase = normalizeBaseUrl(WS_BASE_URL);
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return `${normalizedBase}${normalizedPath}`;
};

export const yjsWsUrl = (path: string): string => joinUrl(YJS_WS_BASE_URL, path);
