'use client';

import { useEffect, useRef } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { toast } from 'sonner';
import { useTier } from '../../lib/useTier';

export default function PaymentSuccessBanner() {
	const searchParams = useSearchParams();
	const router = useRouter();
	const { refetch } = useTier();
	const handled = useRef(false);

	useEffect(() => {
		if (handled.current) return;
		const payment = searchParams?.get('payment');
		const subscription = searchParams?.get('subscription');
		if (!payment && !subscription) return;

		handled.current = true;

		if (payment === 'success') {
			// Give webhook a moment to process then refetch
			const t = setTimeout(() => refetch?.(), 1500);

			toast.success('🎉 Welcome to Pro! Your subscription is now active.', {
				duration: 6000,
				description: 'You now have access to 2 GB uploads, 7-day expiry, and 25 active shares.',
			});

			// Remove the query param so a refresh doesn't re-trigger
			const params = new URLSearchParams(searchParams.toString());
			params.delete('payment');
			params.delete('session_id');
			const newSearch = params.toString();
			router.replace(`/dashboard${newSearch ? `?${newSearch}` : ''}`, { scroll: false });

			return () => clearTimeout(t);
		}

		if (subscription === 'cancelled') {
			const t = setTimeout(() => refetch?.(), 1500);

			toast.info('Subscription cancellation confirmed.', {
				duration: 6000,
				description: 'Your Pro features will remain active until the end of your current billing period.',
			});

			const params = new URLSearchParams(searchParams.toString());
			params.delete('subscription');
			const newSearch = params.toString();
			router.replace(`/dashboard${newSearch ? `?${newSearch}` : ''}`, { scroll: false });

			return () => clearTimeout(t);
		}
	}, [searchParams, router, refetch]);

	return null;
}
