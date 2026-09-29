'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, Plus } from 'lucide-react';

const TITLE_MAP = {
	'/dashboard': 'Overview',
	'/dashboard/share': 'Share',
	'/dashboard/shared': 'Shared',
	'/dashboard/settings': 'Settings',
};

function getTitle(pathname) {
	if (!pathname) return 'Dashboard';
	if (TITLE_MAP[pathname]) return TITLE_MAP[pathname];
	if (pathname.startsWith('/dashboard/share')) return 'Share';
	if (pathname.startsWith('/dashboard/shared')) return 'Shared';
	if (pathname.startsWith('/dashboard/settings')) return 'Settings';
	return 'Dashboard';
}

export default function DashboardHeader({ onOpenMobileNav }) {
	const pathname = usePathname();
	const title = getTitle(pathname);

	return (
		<header
			className="
				sticky
				top-0
				z-20
				w-full
				mb-6
				border-b
				border-quaternary/60
				bg-background/80
				px-4
				py-3
				backdrop-blur-xl
				sm:px-6
				lg:px-10
			">
			<div className="mx-auto flex w-full max-w-2xl items-center justify-between gap-3">
				<div className="flex items-center gap-3 min-w-0">
					<button
						type="button"
						onClick={onOpenMobileNav}
						aria-label="Open menu"
						className="
							flex
							h-8
							w-8
							shrink-0
							items-center
							justify-center
							rounded-lg
							border
							border-quaternary/70
							bg-background/80
							text-secondary
							transition-colors
							hover:border-tertiary/40
							hover:text-primary
							lg:hidden
						">
						<Menu size={16} strokeWidth={1.75} />
					</button>

					<h1 className="min-w-0 truncate text-[15px] font-semibold tracking-tight text-primary sm:text-base">{title}</h1>
				</div>

				<Link
					href="/dashboard/share"
					className="
						inline-flex
						h-8
						shrink-0
						items-center
						gap-1.5
						rounded-lg
						bg-tertiary
						px-3
						text-[12px]
						font-semibold
						text-background
						transition-all
						hover:bg-tertiary/90
						hover:shadow-[0_0_18px_rgba(242,174,112,0.3)]
					">
					<Plus size={13} strokeWidth={2.25} />
					Share
				</Link>
			</div>
		</header>
	);
}
