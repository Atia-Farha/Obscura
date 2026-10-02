'use client';

import { X } from 'lucide-react';
import { usePathname } from 'next/navigation';
import { useEffect } from 'react';

import { useSession } from '../../lib/auth-client';

import NavLinks from './NavLinks';
import UserBadge from './UserBadge';

const navLinkClass = (isActive) => `group relative flex items-center gap-3 overflow-hidden rounded-lg px-3 py-2.5 text-[13px] font-medium transition-all duration-200 ${isActive ? 'text-primary' : 'text-secondary hover:bg-quaternary/40 hover:text-primary'}`;

export default function MobileNav({ open, onClose }) {
	const pathname = usePathname();
	const { data: session } = useSession();

	const userName = session?.user?.name ?? '';
	const userEmail = session?.user?.email ?? '';

	useEffect(() => {
		onClose?.();
	}, [pathname, onClose]);

	useEffect(() => {
		if (typeof document === 'undefined') return;
		document.body.style.overflow = open ? 'hidden' : '';
		return () => {
			document.body.style.overflow = '';
		};
	}, [open]);

	return (
		<>
			<div onClick={onClose} className={`fixed inset-0 z-40 bg-background/70 backdrop-blur-sm transition-opacity duration-200 lg:hidden ${open ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'}`} aria-hidden="true" />

			<aside aria-hidden={!open} className={`fixed left-0 top-0 z-50 flex h-screen w-72 max-w-[85vw] flex-col border-r border-quaternary/80 bg-background transition-transform duration-300 ease-out lg:hidden ${open ? 'translate-x-0' : '-translate-x-full'}`}>
				<div className="flex items-center justify-between px-5 pb-4 pt-5">
					<div className="flex items-center gap-2">
						<div className="flex h-7 w-7 items-center justify-center rounded-lg border border-tertiary/60">
							<div className="h-2 w-2 rounded-full bg-tertiary shadow-[0_0_8px_rgba(242,174,112,0.7)]" />
						</div>
						<span className="text-[13px] font-semibold tracking-[0.16em] text-primary">OBSCURA</span>
					</div>

					<button type="button" onClick={onClose} aria-label="Close menu" className="flex h-7 w-7 items-center justify-center rounded-md text-secondary transition-colors hover:bg-quaternary/40 hover:text-primary">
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
