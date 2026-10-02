'use client';

import { X } from 'lucide-react';
import { usePathname } from 'next/navigation';
import { useEffect } from 'react';

import { useSession } from '../../lib/auth-client';

import Logo from '../ui/Logo';
import NavLinks from './NavLinks';
import UserBadge from './UserBadge';

const navLinkClass = (isActive) => `group relative flex items-center gap-3 overflow-hidden rounded-lg px-3 py-2.5 text-[13px] font-medium transition-all duration-500 ${isActive ? 'text-primary' : 'text-secondary hover:bg-quaternary/40 hover:text-tertiary'}`;

export default function MobileNav({ open, onClose }) {
	const pathname = usePathname();
	const { data: session } = useSession();

	const userName = session?.user?.name ?? '';
	const userEmail = session?.user?.email ?? '';

	// Close the menu whenever the route changes, but only if it's currently open.
	useEffect(() => {
		if (open) onClose?.();
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [pathname]);

	useEffect(() => {
		if (typeof document === 'undefined') return;
		document.body.style.overflow = open ? 'hidden' : '';
		return () => {
			document.body.style.overflow = '';
		};
	}, [open]);

	return (
		<>
			<div onClick={onClose} className={`fixed inset-0 z-40 bg-background/70 backdrop-blur-sm will-change-transform transition-opacit duration-500 lg:hidden ${open ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'}`} aria-hidden="true" />

			<aside aria-hidden={!open} className={`fixed left-0 top-0 z-50 flex h-screen w-72 max-w-[85vw] flex-col border-r border-quaternary/80 bg-background transition-transfor duration-500 ease-out lg:hidden ${open ? 'translate-x-0' : '-translate-x-full'}`}>
				<div className="flex items-center justify-between px-5 pb-4 pt-5">
					<Logo size="lg" />

					<button type="button" onClick={onClose} aria-label="Close menu" className="flex h-7 w-7 items-center justify-center rounded-md text-secondary transition-colors duration-500 hover:bg-quaternary/40 hover:text-primary">
						<X size={15} strokeWidth={1.75} />
					</button>
				</div>

				<NavLinks className="flex flex-col gap-1 px-3" linkClassName={navLinkClass} />

				<div className="mt-auto px-3 pb-4">
					<UserBadge userName={userName} userEmail={userEmail} />
				</div>
			</aside>
		</>
	);
}
