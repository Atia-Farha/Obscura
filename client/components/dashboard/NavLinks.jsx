'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

import { isNavItemActive, NAV_ITEMS } from './nav-config';

export default function NavLinks({ className, linkClassName, showDescriptions = false }) {
	const pathname = usePathname();

	return (
		<nav className={className}>
			{NAV_ITEMS.map((item) => {
				const isActive = isNavItemActive(pathname, item);
				const Icon = item.icon;

				return (
					<Link key={item.href} href={item.href} className={linkClassName(isActive)}>
						{isActive && <span aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-r from-tertiary/15 via-tertiary/8 to-transparent" />}

						<span aria-hidden="true" className={`absolute left-0 top-1/2 h-5 w-[2px] -translate-y-1/2 rounded-r-full transition-opacity duration-500 ${isActive ? 'bg-tertiary opacity-100 shadow-[0_0_8px_rgba(242,174,112,0.7)]' : 'opacity-0'}`} />

						<Icon size={16} strokeWidth={1.75} className={`shrink-0 transition-colors duration-500 ${isActive ? 'text-tertiary' : 'text-secondary group-hover:text-tertiary'}`} />

						{showDescriptions ? (
							<div className="flex min-w-0 flex-col leading-tight">
								<span className="truncate">{item.label}</span>
								<span className="mt-0.5 truncate text-[10px] font-normal text-secondary/70">{item.description}</span>
							</div>
						) : (
							<span>{item.label}</span>
						)}
					</Link>
				);
			})}
		</nav>
	);
}
