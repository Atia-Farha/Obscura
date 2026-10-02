import axios from 'axios';
import { API_BASE_URL } from './env';

const api = axios.create({
	baseURL: API_BASE_URL,
	withCredentials: true,
	headers: {
		'Content-Type': 'application/json',
	},
});

api.interceptors.response.use(
	(response) => response,
	(error) => {
		const serverMessage = error?.response?.data?.error?.message;
		const serverCode = error?.response?.data?.error?.code;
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
