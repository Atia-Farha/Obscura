'use client';

import { X } from 'lucide-react';
import { usePathname } from 'next/navigation';
import { useEffect, useRef } from 'react';

import { useSession } from '../../lib/auth-client';
import { useTier } from '../../lib/useTier';

import Logo from '../ui/Logo';
import NavLinks from './NavLinks';
import UserBadge from './UserBadge';

const navLinkClass = (isActive) => `group relative flex items-center gap-3 overflow-hidden rounded-lg px-3 py-2.5 text-[13px] font-medium transition-all duration-500 ${isActive ? 'text-primary' : 'text-secondary hover:bg-quaternary/40 hover:text-tertiary'}`;

export default function MobileNav({ open, onClose }) {
	const pathname = usePathname();
	const { data: session } = useSession();
	const { tier, isPro } = useTier();

	const userName = session?.user?.name ?? '';
	const userEmail = session?.user?.email ?? '';

	const scrollLockRef = useRef({ active: false, y: 0 });

	useEffect(() => {
		if (open) onClose?.();
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [pathname]);

	useEffect(() => {
		if (typeof document === 'undefined') return;

		const body = document.body;
		const html = document.documentElement;

		const lock = () => {
			const y = window.scrollY;
			scrollLockRef.current = { active: true, y };

			body.style.position = 'fixed';
			body.style.top = `-${y}px`;
			body.style.left = '0';
			body.style.right = '0';
			body.style.width = '100%';
			body.style.overflow = 'hidden';
			html.style.overflow = 'hidden';
		};

		const unlock = () => {
			if (!scrollLockRef.current.active) return;
			const { y } = scrollLockRef.current;
			scrollLockRef.current = { active: false, y: 0 };

			body.style.position = '';
			body.style.top = '';
			body.style.left = '';
			body.style.right = '';
			body.style.width = '';
			body.style.overflow = '';
			html.style.overflow = '';
			window.scrollTo(0, y);
		};

		if (open) lock();
		else unlock();

		return unlock;
	}, [open]);

	return (
		<>
			<div onClick={onClose} className={`fixed inset-0 z-40 bg-background/70 backdrop-blur-sm will-change-transform transition-opacity duration-500 lg:hidden ${open ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'}`} aria-hidden="true" />

			<aside aria-hidden={!open} className={`fixed left-0 top-0 z-50 flex h-screen w-72 max-w-[85vw] flex-col overflow-hidden border-r border-quaternary/80 bg-background transition-transform duration-500 ease-out lg:hidden ${open ? 'translate-x-0' : '-translate-x-full'}`}>
				<div className="flex shrink-0 items-center justify-between px-5 pb-4 pt-5">
					<Logo size="lg" />

					<button type="button" onClick={onClose} aria-label="Close menu" className="flex h-7 w-7 items-center justify-center rounded-md text-secondary transition-colors duration-500 hover:bg-quaternary/40 hover:text-primary">
						<X size={15} strokeWidth={1.75} />
					</button>
				</div>

				<div className="min-h-0 flex-1 overflow-y-auto px-3">
					<NavLinks className="flex flex-col gap-1" linkClassName={navLinkClass} />
				</div>

				<div className="shrink-0 px-3 pb-4 pt-2">
					<UserBadge userName={userName} userEmail={userEmail} tier={tier} isPro={isPro} />
				</div>
			</aside>
		</>
	);
}
