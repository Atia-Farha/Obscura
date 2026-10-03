'use client';

import { useState } from 'react';
import DashboardHeader from './DashboardHeader';
import MobileNav from './MobileNav';
import { useTier } from '../../lib/useTier';

export default function DashboardShell({ children }) {
	const [mobileNavOpen, setMobileNavOpen] = useState(false);

	useTier();

	return (
		<>
			<MobileNav open={mobileNavOpen} onClose={() => setMobileNavOpen(false)} />

			<div className="flex min-h-screen min-w-0 flex-1 flex-col">
				<DashboardHeader onOpenMobileNav={() => setMobileNavOpen(true)} />

				<main className="min-w-0 flex-1 px-4 pb-16 sm:px-6 sm:pb-16 lg:px-10">
					<div className="mx-auto w-full max-w-2xl">{children}</div>
				</main>
			</div>
		</>
	);
}
