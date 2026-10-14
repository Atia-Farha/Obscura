const rtf = new Intl.RelativeTimeFormat(undefined, { numeric: 'auto' });

function toDate(input) {
	if (input instanceof Date) return input;
	if (typeof input === 'string' || typeof input === 'number') {
		const d = new Date(input);
		return Number.isNaN(d.getTime()) ? null : d;
	}
	return null;
}

export function formatRelativePhrase(input) {
	const date = toDate(input);
	if (!date) return null;

	const diffMs = date.getTime() - Date.now();
	const abs = Math.abs(diffMs);
	if (abs < 60_000) return diffMs < 0 ? 'just now' : 'in a moment';
	if (abs < 3_600_000) {
		const m = Math.round(abs / 60_000);
		return diffMs < 0 ? `${m} minute${m === 1 ? '' : 's'} ago` : `in ${m} minute${m === 1 ? '' : 's'}`;
	}
	if (abs < 86_400_000) {
		const h = Math.round(abs / 3_600_000);
		return diffMs < 0 ? `${h} hour${h === 1 ? '' : 's'} ago` : `in ${h} hour${h === 1 ? '' : 's'}`;
	}
	const d = Math.round(abs / 86_400_000);
	return diffMs < 0 ? `${d} day${d === 1 ? '' : 's'} ago` : `in ${d} day${d === 1 ? '' : 's'}`;
}

export function formatRelativeTime(input) {
	const date = toDate(input);
	if (!date) return '—';

	const diffMs = date.getTime() - Date.now();
	const abs = Math.abs(diffMs);
	if (abs < 60_000) return diffMs < 0 ? 'just now' : 'in a moment';
	if (abs < 3_600_000) return rtf.format(Math.round(diffMs / 60_000), 'minute');
	if (abs < 86_400_000) return rtf.format(Math.round(diffMs / 3_600_000), 'hour');
	if (abs < 2_592_000_000) return rtf.format(Math.round(diffMs / 86_400_000), 'day');
	return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export function isPast(input) {
	const date = toDate(input);
	if (!date) return false;
	return date.getTime() < Date.now();
}
