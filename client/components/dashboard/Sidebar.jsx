'use client';

import { useSession } from '../../lib/auth-client';

import Logo from '../ui/Logo';
import NavLinks from './NavLinks';
import UserBadge from './UserBadge';
import { useTier } from '../../lib/useTier';

const navLinkClass = (isActive) => `group relative flex items-center gap-3 overflow-hidden rounded-lg px-3 py-2.5 text-[13px] font-medium transition-all duration-500 ${isActive ? 'text-primary' : 'text-secondary hover:bg-quaternary/40 hover:text-tertiary'}`;

export default function Sidebar() {
	const { data: session } = useSession();
	const { tier, isPro } = useTier();

	const userName = session?.user?.name ?? '';
	const userEmail = session?.user?.email ?? '';

	return (
		<aside className="fixed inset-y-0 left-0 z-30 hidden h-screen w-64 shrink-0 flex-col overflow-hidden border-r border-quaternary/80 bg-background/80 backdrop-blur-xl will-change-transform lg:flex">
			<div aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-0 w-px bg-gradient-to-b from-transparent via-tertiary/20 to-transparent" />

			<div className="px-4 pb-6 pt-7">
				<Logo size="lg" />
			</div>

			<div className="min-h-0 flex-1 overflow-y-auto px-3">
				<NavLinks className="flex flex-col gap-1" linkClassName={navLinkClass} showDescriptions />
			</div>

			<div className="px-3 pb-4 pt-2">
				<UserBadge userName={userName} userEmail={userEmail} tier={tier} isPro={isPro} />
			</div>
		</aside>
	);
}
