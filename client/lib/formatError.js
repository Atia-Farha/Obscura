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

	if (upper === 'UNAUTHORIZED' || err?.status === 401 || upper.includes('NOT LOGGED IN') || upper.includes('UNAUTHORIZED')) {
		return 'You are not logged in. Please log in to access this resource.';
	}

	if (upper === 'FORBIDDEN' || err?.status === 403 || upper.includes("DON'T HAVE PERMISSION")) {
		return "You don't have permission to perform this action.";
	}

	if (upper === 'INVALID_EMAIL_OR_PASSWORD' || upper === 'INVALID_CREDENTIALS' || upper.includes('INCORRECT EMAIL OR PASSWORD') || upper.includes('INVALID EMAIL OR PASSWORD')) {
		return 'Incorrect email address or password.';
	}

	if (upper === 'USER_ALREADY_EXISTS' || upper.includes('ALREADY EXISTS') || upper.includes('EMAIL ALREADY IN USE')) {
		return 'An account with this email address already exists.';
	}

	if (upper === 'TOO_MANY_REQUESTS' || err?.status === 429) {
		return 'Too many requests. Please wait a moment before trying again.';
	}

	return normalized || fallback;
}
