'use client';

import { SWRConfig } from 'swr';
import api from '../../lib/api';

const swrConfig = {
	fetcher: (url) => api.get(url).then((res) => res.data),
	revalidateOnFocus: true,
	shouldRetryOnError: true,
	dedupingInterval: 10_000,
	errorRetryCount: 3,
};

export function SWRProvider({ children }) {
	return <SWRConfig value={swrConfig}>{children}</SWRConfig>;
}
