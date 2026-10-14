'use client';

import useSWR from 'swr';
import { useSession } from './auth-client';
import { getMyTier } from './subscriptions';

const FALLBACK = {
	tier: 'FREE',
	expiresAt: null,
	limits: {
		maxShareSize: 250 * 1024 * 1024,
		maxActiveShares: 3,
		maxExpiryHours: 12,
	},
};

export function useTier() {
	const { data: session, isPending } = useSession();
	const swrKey = session?.user ? '/api/v1/subscriptions/tier' : null;

	const { data, error, isLoading, mutate } = useSWR(swrKey, getMyTier, {
		revalidateOnFocus: false,
		revalidateOnReconnect: false,
		dedupingInterval: 60_000,
	});

	const safe = data ?? FALLBACK;
	const limits = safe.limits;

	return {
		tier: safe.tier,
		isPro: safe.tier === 'PRO',
		expiresAt: safe.expiresAt,
		cancelAtPeriodEnd: Boolean(safe.cancelAtPeriodEnd),
		maxShareSize: limits.maxShareSize,
		maxExpiryHours: limits.maxExpiryHours,
		maxActiveShares: limits.maxActiveShares,
		isLoading: isPending || isLoading,
		error,
		refetch: mutate,
	};
}
