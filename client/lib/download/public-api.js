import axios from 'axios';
import { API_BASE_URL } from '../env';

const publicApi = axios.create({
	baseURL: API_BASE_URL,
	withCredentials: false,
	headers: {
		'Content-Type': 'application/json',
	},
});

function unwrap(payload) {
	if (payload && typeof payload === 'object' && 'success' in payload && 'data' in payload) {
		return Array.isArray(payload.data) ? payload.data : { ...payload.data };
	}
	return payload;
}

function humanizeServerMessage(message) {
	if (!message || typeof message !== 'string') return message;

	const withRelative = message.replace(/\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z?/g, (iso) => {
		const date = new Date(iso);
		if (Number.isNaN(date.getTime())) return iso;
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
	});

	return withRelative
		.replace(/\b(on|at)\s+((?:\d+\s+(?:minute|hour|day)s?\s+ago)|just now)\b/gi, '$2')
		.replace(/\bon\s+in\s+/gi, 'in ')
		.replace(/\b(activates?|created?|scheduled?)\s+on\s+((?:\d+\s+(?:minute|hour|day)s?\s+ago)|just now|in\s+\d+\s+(?:minute|hour|day)s?)\b/gi, '$1 $2');
}

publicApi.interceptors.response.use(
	(response) => {
		response.data = unwrap(response.data);
		return response;
	},
	(error) => {
		const data = error?.response?.data;
		const serverMessage = data?.message ?? data?.error?.message;
		const serverCode = data?.code ?? data?.error?.code;
		if (serverMessage) {
			const normalised = new Error(humanizeServerMessage(serverMessage));
			normalised.code = serverCode ?? 'UNKNOWN';
			normalised.status = error.response.status;
			return Promise.reject(normalised);
		}
		return Promise.reject(error);
	},
);

export default publicApi;
