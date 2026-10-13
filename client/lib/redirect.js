const DEFAULT_REDIRECT = '/dashboard';

export function sanitizeRedirect(value, fallback = DEFAULT_REDIRECT) {
	if (typeof value !== 'string' || value.length === 0) return fallback;
	if (!value.startsWith('/')) return fallback;
	if (value.startsWith('//')) return fallback;
	if (value.startsWith('/\\')) return fallback;
	return value;
}
