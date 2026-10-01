import axios from 'axios';

const api = axios.create({
	baseURL: process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000',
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
