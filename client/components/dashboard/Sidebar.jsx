'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Settings as SettingsIcon } from 'lucide-react';
import { NAV_ITEMS, isNavItemActive } from './nav-config';

export default function Sidebar() {
	const pathname = usePathname();

	return (
		<aside className="fixed inset-y-0 left-0 z-30 hidden h-screen w-64 shrink-0 flex-col overflow-y-auto border-r border-quaternary/80 bg-background/80 backdrop-blur-xl lg:flex">
			{/* Subtle vertical gradient line at the right edge */}
			<div aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-0 w-px bg-gradient-to-b from-transparent via-tertiary/20 to-transparent" />

			{/* Logo */}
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

			{/* Nav */}
			<nav className="flex flex-col gap-1 px-3">
				{NAV_ITEMS.map((item) => {
					const isActive = isNavItemActive(pathname, item);
					const Icon = item.icon;

					return (
						<Link
							key={item.href}
							href={item.href}
							className={`
                group
                relative
                flex
                items-center
                gap-3
                overflow-hidden
                rounded-lg
                px-3
                py-2.5
                text-[13px]
                font-medium
                transition-all
                duration-200
                ${isActive ? 'text-primary' : 'text-secondary hover:bg-quaternary/40 hover:text-primary'}
              `}>
							{isActive && (
								<span
									aria-hidden="true"
									className="
                    absolute
                    inset-0
                    -z-10
                    bg-gradient-to-r
                    from-tertiary/15
                    via-tertiary/8
                    to-transparent
                  "
								/>
							)}

							<span
								aria-hidden="true"
								className={`
                  absolute
                  left-0
                  top-1/2
                  h-5
                  w-[2px]
                  -translate-y-1/2
                  rounded-r-full
                  transition-opacity
                  ${isActive ? 'bg-tertiary opacity-100 shadow-[0_0_8px_rgba(242,174,112,0.7)]' : 'opacity-0'}
                `}
							/>

							<Icon
								size={16}
								strokeWidth={1.75}
								className={`
                  shrink-0
                  transition-colors
                  ${isActive ? 'text-tertiary' : 'text-secondary group-hover:text-primary'}
                `}
							/>

							<div className="flex min-w-0 flex-col leading-tight">
								<span className="truncate">{item.label}</span>
								<span className="mt-0.5 truncate text-[10px] font-normal text-secondary/70">{item.description}</span>
							</div>
						</Link>
					);
				})}
			</nav>

			{/* Footer account card */}
			<div className="mt-auto px-3 pb-4">
				<div className="rounded-xl border border-quaternary/80 bg-quaternary/20 p-3">
					<div className="flex items-center gap-2.5">
						<div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-tertiary/30 to-tertiary/5 ring-1 ring-tertiary/30">
							<span className="text-[11px] font-semibold text-tertiary">AT</span>
						</div>

						<div className="min-w-0 flex-1 leading-tight">
							<p className="truncate text-[12px] font-semibold text-primary">Atia Farha</p>
							<p className="truncate text-[10px] text-secondary">atia@obscura.app</p>
						</div>

						<Link
							href="/dashboard/settings"
							aria-label="Settings"
							className="
                flex
                h-7
                w-7
                shrink-0
                items-center
                justify-center
                rounded-md
                text-secondary
                transition-colors
                hover:bg-quaternary/60
                hover:text-primary
              ">
							<SettingsIcon size={13} strokeWidth={1.75} />
						</Link>
					</div>
				</div>
			</div>
		</aside>
	);
}
