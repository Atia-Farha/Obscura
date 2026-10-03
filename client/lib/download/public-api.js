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
			const normalised = new Error(serverMessage);
			normalised.code = serverCode ?? 'UNKNOWN';
			normalised.status = error.response.status;
			return Promise.reject(normalised);
		}
		return Promise.reject(error);
	},
);

export default publicApi;
