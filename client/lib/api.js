import axios from 'axios';
import { API_BASE_URL } from './env';
import { humanizeServerMessage } from './formatError';

function unwrap(payload) {
	if (payload && typeof payload === 'object' && 'success' in payload && 'data' in payload) {
		const inner = Array.isArray(payload.data) ? payload.data : { ...payload.data };
		return { data: inner, __raw: payload };
	}
	return { data: payload, __raw: payload };
}

function createInstance({ withCredentials, humanizeMessages = false }) {
	const instance = axios.create({
		baseURL: typeof window !== 'undefined' ? '' : API_BASE_URL, 
		withCredentials,
		headers: {
			'Content-Type': 'application/json',
		},
	});

	instance.interceptors.response.use(
		(response) => {
			const unwrapped = unwrap(response.data);
			response.data = unwrapped.data;
			response.__envelope = unwrapped.__raw;
			return response;
		},
		(error) => {
			const data = error?.response?.data;
			const serverMessage = data?.message ?? data?.error?.message;
			const serverCode = data?.code ?? data?.error?.code;
			if (serverMessage) {
				const message = humanizeMessages ? humanizeServerMessage(serverMessage) : serverMessage;
				const normalised = new Error(message ?? '');
				normalised.code = serverCode ?? 'UNKNOWN';
				normalised.status = error.response.status;
				return Promise.reject(normalised);
			}
			return Promise.reject(error);
		},
	);

	return instance;
}

export function createApi(options) {
	return createInstance(options);
}

export async function putBlob(url, blob, { signal, headers, withCredentials = false } = {}) {
	const instance = createInstance({ withCredentials, humanizeMessages: false });
	const response = await instance.put(url, blob, {
		signal,
		headers: {
			'Content-Type': 'application/octet-stream',
			...headers,
		},
		maxRedirects: 0,
		transformRequest: [(data) => data],
	});
	return response;
}

const api = createInstance({ withCredentials: true });
const publicApi = createInstance({ withCredentials: false, humanizeMessages: true });

export default api;
export { api, publicApi };
