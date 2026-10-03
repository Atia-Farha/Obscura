'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import FullPageLoader from '../ui/FullPageLoader';
import { useSession } from '../../lib/auth-client';

export function GuestGuard({ children }) {
	const { data: session, isPending } = useSession();
	const router = useRouter();

	useEffect(() => {
		if (isPending || !session) return;

		if (!session.user.emailVerified) {
			router.replace('/verify-email');
			return;
		}

		router.replace('/dashboard');
	}, [isPending, session, router]);

	if (isPending || session) {
		return <FullPageLoader />;
	}

	return children;
}
