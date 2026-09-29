'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect } from 'react';
import { Settings as SettingsIcon, X } from 'lucide-react';
import { NAV_ITEMS, isNavItemActive } from './nav-config';

export default function MobileNav({ open, onClose }) {
	const pathname = usePathname();

	// Close drawer whenever route changes
	useEffect(() => {
		onClose?.();
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [pathname]);

	// Lock body scroll while drawer is open
	useEffect(() => {
		if (typeof document === 'undefined') return;
		document.body.style.overflow = open ? 'hidden' : '';
		return () => {
			document.body.style.overflow = '';
		};
	}, [open]);

	return (
		<>
			{/* Overlay */}
			<div
				onClick={onClose}
				className={`
          fixed
          inset-0
          z-40
          bg-background/70
          backdrop-blur-sm
          transition-opacity
          duration-200
          lg:hidden
          ${open ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'}
        `}
				aria-hidden="true"
			/>

			{/* Drawer */}
			<aside
				aria-hidden={!open}
				className={`
          fixed
          left-0
          top-0
          z-50
          flex
          h-screen
          w-72
          max-w-[85vw]
          flex-col
          border-r
          border-quaternary/80
          bg-background
          transition-transform
          duration-300
          ease-out
          lg:hidden
          ${open ? 'translate-x-0' : '-translate-x-full'}
        `}>
				{/* Drawer header */}
				<div className="flex items-center justify-between px-5 pb-4 pt-5">
					<div className="flex items-center gap-2">
						<div className="flex h-7 w-7 items-center justify-center rounded-lg border border-tertiary/60">
							<div className="h-2 w-2 rounded-full bg-tertiary shadow-[0_0_8px_rgba(242,174,112,0.7)]" />
						</div>
						<span className="text-[13px] font-semibold tracking-[0.16em] text-primary">OBSCURA</span>
					</div>

					<button
						type="button"
						onClick={onClose}
						aria-label="Close menu"
						className="
              flex
              h-7
              w-7
              items-center
              justify-center
              rounded-md
              text-secondary
              transition-colors
              hover:bg-quaternary/40
              hover:text-primary
            ">
						<X size={15} strokeWidth={1.75} />
					</button>
				</div>

				{/* Nav */}
				<nav className="flex flex-col gap-1 px-3">
					{NAV_ITEMS.map((item) => {
						const active = isNavItemActive(pathname, item);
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
                  ${active ? 'text-primary' : 'text-secondary hover:bg-quaternary/40 hover:text-primary'}
                `}>
								{active && (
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
                    ${active ? 'bg-tertiary opacity-100 shadow-[0_0_8px_rgba(242,174,112,0.7)]' : 'opacity-0'}
                  `}
								/>

								<Icon
									size={16}
									strokeWidth={1.75}
									className={`
                    shrink-0
                    transition-colors
                    ${active ? 'text-tertiary' : 'text-secondary group-hover:text-primary'}
                  `}
								/>

								<span>{item.label}</span>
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
		</>
	);
}
