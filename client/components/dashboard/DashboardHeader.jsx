'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Crown, Menu, Plus } from 'lucide-react';

import { isNavItemActive, NAV_ITEMS } from './nav-config';
import { useTier } from '../../lib/useTier';

function getTitle(pathname) {
	const match = NAV_ITEMS.find((item) => isNavItemActive(pathname, item));
	if (match) return match.label;
	if (pathname?.startsWith('/dashboard/settings')) return 'Settings';
	return 'Dashboard';
}

export default function DashboardHeader({ onOpenMobileNav }) {
	const pathname = usePathname();
	const title = getTitle(pathname);
	const { tier, isPro, isLoading: tierLoading } = useTier();

	return (
		<header className="sticky top-0 z-20 mb-6 w-full border-b border-quaternary/60 bg-background/80 px-4 py-3 backdrop-blur-xl will-change-transform sm:px-6 lg:px-10">
			<div className="mx-auto flex w-full max-w-2xl items-center justify-between gap-3">
				<div className="flex min-w-0 items-center gap-3">
					<button type="button" onClick={onOpenMobileNav} aria-label="Open menu" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-quaternary/70 bg-background/80 text-secondary transition-colors duration-500 hover:border-tertiary/40 hover:text-primary lg:hidden">
						<Menu size={16} strokeWidth={1.75} />
					</button>

					<h1 className="min-w-0 truncate text-[15px] font-semibold tracking-tight text-primary sm:text-base">{title}</h1>
				</div>

				<div className="flex shrink-0 items-center gap-2">
					{!tierLoading && (
						<span title={`Plan: ${tier}`} className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.1em] ${isPro ? 'border-tertiary/40 bg-tertiary/10 text-tertiary' : 'border-quaternary bg-quaternary/15 text-secondary'}`}>
							{isPro ? <Crown size={10} strokeWidth={2.25} /> : null}
							{tier}
						</span>
					)}

					<Link href="/dashboard/share" className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg bg-tertiary px-3 text-[12px] font-semibold text-background transition-all duration-500 hover:bg-tertiary/90 hover:shadow-[0_0_18px_rgba(242,174,112,0.3)]">
						<Plus size={13} strokeWidth={2.25} />
						Share
					</Link>
				</div>
			</div>
		</header>
	);
}
