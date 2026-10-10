'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, Plus } from 'lucide-react';

import { isNavItemActive, NAV_ITEMS } from './nav-config';

function getTitle(pathname) {
	const match = NAV_ITEMS.find((item) => isNavItemActive(pathname, item));
	if (match) return match.label;
	if (pathname?.startsWith('/dashboard/settings')) return 'Settings';
	return 'Dashboard';
}

export default function DashboardHeader({ onOpenMobileNav }) {
	const pathname = usePathname();
	const title = getTitle(pathname);

	return (
		<header className="sticky top-0 z-20 mb-8 w-full border-b border-quaternary/60 bg-background/85 px-4 sm:px-6 lg:px-8 xl:px-10 backdrop-blur-xl will-change-transform">
			<div className="mx-auto flex h-14 w-full max-w-[1280px] items-center justify-between gap-3">
				<div className="flex min-w-0 items-center gap-3">
					<button type="button" onClick={onOpenMobileNav} aria-label="Open menu" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-quaternary/80 bg-quaternary/15 text-secondary transition-colors duration-500 hover:border-tertiary/40 hover:text-primary lg:hidden">
						<Menu size={15} strokeWidth={1.75} />
					</button>

					<h1 className="min-w-0 truncate text-[14px] font-semibold tracking-tight text-primary sm:text-[14.5px]">{title}</h1>
				</div>

				<div className="flex shrink-0 items-center gap-2">
					<Link href="/dashboard/share" className="inline-flex h-9 items-center gap-1.5 rounded-md bg-tertiary px-3.5 text-[12.5px] font-semibold text-background transition-colors duration-500 hover:bg-tertiary/90">
						<Plus size={13} strokeWidth={2.25} />
						Share
					</Link>
				</div>
			</div>
		</header>
	);
}
