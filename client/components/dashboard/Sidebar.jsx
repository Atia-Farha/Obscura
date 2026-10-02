'use client';

import { useSession } from '../../lib/auth-client';

import NavLinks from './NavLinks';
import UserBadge from './UserBadge';

const navLinkClass = (isActive) => `group relative flex items-center gap-3 overflow-hidden rounded-lg px-3 py-2.5 text-[13px] font-medium transition-all duration-200 ${isActive ? 'text-primary' : 'text-secondary hover:bg-quaternary/40 hover:text-primary'}`;

export default function Sidebar() {
	const { data: session } = useSession();

	const userName = session?.user?.name ?? '';
	const userEmail = session?.user?.email ?? '';

	return (
		<aside className="fixed inset-y-0 left-0 z-30 hidden h-screen w-64 shrink-0 flex-col overflow-y-auto border-r border-quaternary/80 bg-background/80 backdrop-blur-xl lg:flex">
			<div aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-0 w-px bg-gradient-to-b from-transparent via-tertiary/20 to-transparent" />

			<div className="flex items-center gap-2.5 px-6 pb-6 pt-7">
				<div className="relative flex h-6 w-6 items-center justify-center">
					<div className="absolute inset-0 rounded-full bg-tertiary/20 blur-md" />
					<div className="relative flex h-5 w-5 items-center justify-center rounded-full border-[1.5px] border-tertiary">
						<div className="h-2 w-2 rounded-full bg-tertiary shadow-[0_0_8px_rgba(242,174,112,0.7)]" />
					</div>
				</div>

				<div className="flex flex-col leading-none">
					<span className="font-bricolage text-[15px] font-semibold tracking-[0.18em] text-primary">OBSCURA</span>
					<span className="mt-1 text-[9px] font-medium uppercase tracking-[0.25em] text-secondary/70">Encrypted sharing</span>
				</div>
			</div>

			<NavLinks className="flex flex-col gap-1 px-3" linkClassName={navLinkClass} showDescriptions />

			<div className="mt-auto px-3 pb-4">
				<UserBadge userName={userName} userEmail={userEmail} />
			</div>
		</aside>
	);
}
