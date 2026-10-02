import axios from 'axios';
import { API_BASE_URL } from './env';

const api = axios.create({
	baseURL: API_BASE_URL,
	withCredentials: true,
	headers: {
		'Content-Type': 'application/json',
	},
});

function unwrap(payload) {
	if (payload && typeof payload === 'object' && 'success' in payload && 'data' in payload) {
		const inner = Array.isArray(payload.data) ? payload.data : { ...payload.data };
		return { data: inner, __raw: payload };
	}
	return { data: payload, __raw: payload };
}

api.interceptors.response.use(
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
			const normalised = new Error(serverMessage);
			normalised.code = serverCode ?? 'UNKNOWN';
			normalised.status = error.response.status;
			return Promise.reject(normalised);
		}
		return Promise.reject(error);
	},
);

export default api;
