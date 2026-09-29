import axios from "axios";

export const api = axios.create({
	baseURL: process.env.NEXT_PUBLIC_API_URL,
	withCredentials: true,
});

api.interceptors.response.use(
	(response) => response,
	(error) => {
		const normalized = {
			code: error?.response?.data?.error?.code ?? "UNKNOWN_ERROR",
			message: error?.response?.data?.error?.message ?? "Something went wrong.",
			status: error?.response?.status,
		};
		return Promise.reject(normalized);
	}
);
