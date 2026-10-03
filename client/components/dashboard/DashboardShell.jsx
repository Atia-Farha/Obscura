'use client';

import { useState } from 'react';
import DashboardHeader from './DashboardHeader';
import MobileNav from './MobileNav';

export default function DashboardShell({ children }) {
	const [mobileNavOpen, setMobileNavOpen] = useState(false);

	return (
		<>
			<MobileNav open={mobileNavOpen} onClose={() => setMobileNavOpen(false)} />

			<div className="flex min-h-screen min-w-0 flex-1 flex-col">
				<DashboardHeader onOpenMobileNav={() => setMobileNavOpen(true)} />

				<main className="min-w-0 flex-1 px-4 pb-16 sm:px-6 sm:pb-16 lg:px-8 xl:px-10">
					<div className="mx-auto w-full max-w-[1280px] 2xl:max-w-[1400px]">{children}</div>
				</main>
			</div>
		</>
	);
}
