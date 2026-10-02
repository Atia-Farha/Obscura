'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useEffect } from 'react';
import FullPageLoader from '../ui/FullPageLoader';
import { useSession } from '../../lib/auth-client';

// const DISABLED = true;

export function AuthGuard({ children }) {
	const { data: session, isPending } = useSession();
	const router = useRouter();
	const pathname = usePathname();

	useEffect(() => {
		// if (DISABLED) return;

		if (isPending) return;

		if (!session) {
			router.replace(`/login?redirectTo=${encodeURIComponent(pathname)}`);
			return;
		}

		if (!session.user.emailVerified) {
			router.replace('/verify-email');
		}
	}, [isPending, session, router, pathname]);

	// if (DISABLED) return children;

	if (isPending) {
		return <FullPageLoader />;
	}

	if (!session) return null;

	if (!session.user.emailVerified) return null;

	return children;
}
