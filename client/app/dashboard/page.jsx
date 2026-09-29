'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { AuthGuard } from '../../components/auth/AuthGuard';

function DashboardContent() {
	const router = useRouter();

	useEffect(() => {
		router.replace('/dashboard/share');
	}, [router]);

	return null;
}

export default function DashboardPage() {
	return (
		<AuthGuard>
			<DashboardContent />
		</AuthGuard>
	);
}
