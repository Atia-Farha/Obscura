import { formatRelativePhrase } from './time';

export function humanizeServerMessage(message) {
	if (!message || typeof message !== 'string') return message;

	const withRelative = message.replace(/\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z?/g, (iso) => {
		return formatRelativePhrase(iso) ?? iso;
	});

	return withRelative
		.replace(/\b(on|at)\s+((?:\d+\s+(?:minute|hour|day)s?\s+ago)|just now)\b/gi, '$2')
		.replace(/\bon\s+in\s+/gi, 'in ')
		.replace(/\b(activates?|created?|scheduled?)\s+on\s+((?:\d+\s+(?:minute|hour|day)s?\s+ago)|just now|in\s+\d+\s+(?:minute|hour|day)s?)\b/gi, '$1 $2');
}

export function formatErrorMessage(err, fallback = 'Something went wrong. Please try again.') {
	if (!err) return fallback;
	let rawMessage = '';
	if (typeof err === 'string') {
		rawMessage = err;
	} else if (err.message && typeof err.message === 'string') {
		rawMessage = err.message;
	} else if (err.error && typeof err.error === 'string') {
		rawMessage = err.error;
	} else if (err.error?.message && typeof err.error.message === 'string') {
		rawMessage = err.error.message;
	}
	const normalized = rawMessage.trim();
	const upper = normalized.toUpperCase();

	if (
		upper === 'INVALID_EMAIL_OR_PASSWORD' ||
		upper === 'INVALID_CREDENTIALS' ||
		upper.includes('CREDENTIAL') ||
		(upper.includes('EMAIL') && upper.includes('PASSWORD'))
	) {
		return 'Incorrect email address or password.';
	}

	if (upper.includes('PASSWORD') && (upper.includes('INCORRECT') || upper.includes('WRONG') || upper.includes('INVALID'))) {
		return 'Incorrect password.';
	}

	if (upper === 'UNAUTHORIZED' || err?.status === 401 || upper.includes('NOT LOGGED IN')) {
		return 'You are not logged in. Please log in to access this resource.';
	}
	if (upper === 'FORBIDDEN' || err?.status === 403 || upper.includes("DON'T HAVE PERMISSION")) {
		return "Email isn't verified yet. Please check your inbox for the link to verify.";
	}
	if (upper === 'USER_ALREADY_EXISTS' || upper.includes('ALREADY EXISTS') || upper.includes('EMAIL ALREADY IN USE')) {
		return 'An account with this email address already exists.';
	}
	if (upper === 'TOO_MANY_REQUESTS' || err?.status === 429) {
		return 'Too many requests. Please wait a moment before trying again.';
	}
	return normalized || fallback;
}