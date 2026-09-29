'use client';

import Link from 'next/link';
import { AuthGuard } from '../../components/auth/AuthGuard';
import { useSession } from '../../lib/auth-client';

// STUB — this page exists only to prove route protection works
// end-to-end (login -> redirect here; visiting while logged out ->
// bounced to /login). Replace this content with the real dashboard.
function DashboardContent() {
	const { data: session } = useSession();

	return (
		<div className="min-h-screen bg-[#0f0e17] flex flex-col items-center justify-center gap-4 text-primary">
			<p className="text-[14px]">Signed in as {session?.user?.email}</p>
			<Link href="/settings" className="text-[12px] text-secondary underline underline-offset-2 hover:text-primary">
				Account settings
			</Link>
		</div>
	);
}

export default function DashboardPage() {
	return (
		<AuthGuard>
			<DashboardContent />
		</AuthGuard>
	);
}
