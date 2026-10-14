const DEFAULT_API_BASE_URL = 'http://localhost:4000';
const DEFAULT_SERVER_APP_URL = 'http://localhost:3000';
const DEFAULT_CLIENT_APP_URL = typeof window !== 'undefined' ? window.location.origin : DEFAULT_SERVER_APP_URL;

export const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? DEFAULT_API_BASE_URL;

export const APP_BASE_URL = process.env.NEXT_PUBLIC_APP_URL ?? DEFAULT_CLIENT_APP_URL;
export const SERVER_APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? DEFAULT_SERVER_APP_URL;
