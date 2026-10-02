const DEFAULT_API_BASE_URL = 'http://localhost:4000';
const DEFAULT_APP_BASE_URL = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000';

export const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? DEFAULT_API_BASE_URL;

export const APP_BASE_URL = process.env.NEXT_PUBLIC_APP_URL ?? DEFAULT_APP_BASE_URL;
