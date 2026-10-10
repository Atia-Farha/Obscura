'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import Container from './Container';
import Logo from '../ui/Logo';

const Navbar = ({ onMenuClick }) => {
	const pathname = usePathname();
	const isHome = pathname === '/';

	const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
	const [activeSection, setActiveSection] = useState('');
	const [isAtTop, setIsAtTop] = useState(true);

	useEffect(() => {
		if (!isHome) return undefined;

		const SECTION_IDS = ['features', 'how-to-use', 'pricing', 'faq'];
		const NAV_OFFSET = 120;

		const syncHash = (hash) => {
			const currentHash = window.location.hash.replace(/^#/, '');
			if (currentHash === hash) return;
			const target = hash ? `/#${hash}` : `${pathname}${window.location.search}`;
			window.history.replaceState(null, '', target);
		};

		const computeActive = () => {
			const elements = SECTION_IDS.map((id) => document.getElementById(id)).filter(Boolean);

			if (elements.length === 0) {
				return { id: '', top: true };
			}

			const probeY = window.scrollY + NAV_OFFSET;

			let activeId = '';
			let activeTop = -Infinity;

			for (const el of elements) {
				const top = el.getBoundingClientRect().top + window.scrollY;
				if (top <= probeY && top > activeTop) {
					activeTop = top;
					activeId = el.id;
				}
			}

			return { id: activeId, top: window.scrollY < 100 };
		};

		const update = () => {
			const { id, top } = computeActive();

			setIsAtTop(top);
			setActiveSection(id ? `#${id}` : '');
			syncHash(id);
		};

		update();

		let raf = 0;
		const onScroll = () => {
			if (raf) return;
			raf = window.requestAnimationFrame(() => {
				raf = 0;
				update();
			});
		};

		window.addEventListener('scroll', onScroll, { passive: true });
		window.addEventListener('resize', onScroll);

		return () => {
			if (raf) window.cancelAnimationFrame(raf);
			window.removeEventListener('scroll', onScroll);
			window.removeEventListener('resize', onScroll);
		};
	}, [isHome, pathname]);

	const handleMenuClick = () => {
		setIsMobileMenuOpen(!isMobileMenuOpen);

		if (onMenuClick) {
			onMenuClick();
		}
	};

	const closeMobileMenu = () => {
		setIsMobileMenuOpen(false);
	};

	const navItems = [
		{ label: 'Features', href: '/#features', key: 'features', isActive: !isAtTop && activeSection === '#features' },
		{ label: 'How it works', href: '/#how-to-use', key: 'how-to-use', isActive: !isAtTop && activeSection === '#how-to-use' },
		{ label: 'Pricing', href: '/#pricing', key: 'pricing', isActive: !isAtTop && activeSection === '#pricing' },
		{ label: 'FAQ', href: '/#faq', key: 'faq', isActive: !isAtTop && activeSection === '#faq' },
	];

	return (
		<header className="fixed inset-x-0 top-0 z-[9999]">
			<Container>
				<div className="mt-3 sm:mt-4">
					{/* Floating liquid-glass bar */}
					<div className="relative">
						{/* Specular hairline at the very top — single 1px highlight, not a fill */}
						<div className="pointer-events-none absolute inset-x-3 top-0 h-px rounded-full bg-gradient-to-r from-transparent via-white/35 to-transparent" />

						<nav
							className="flex items-center justify-between rounded-2xl border border-quaternary/30 bg-background/70 px-2.5 py-2 backdrop-blur-xl backdrop-saturate-150 sm:px-3 sm:py-2.5"
							style={{
								background: 'linear-gradient(180deg, rgba(255,255,255,0.08) 0%, rgba(255,255,255,0.03) 35%, rgba(29,27,44,0.55) 100%)',
								boxShadow: '0 1px 0 0 rgba(255,255,255,0.10) inset, 0 0 0 1px rgba(255,255,255,0.04), 0 8px 24px -8px rgba(0,0,0,0.5)',
							}}>
							{/* Left: logo */}
							<Link href="/" className="flex items-center gap-2 rounded-lg px-1 py-1" aria-label="Obscura home">
								<Logo size="lg" />
							</Link>

							{/* Center: nav links wrapped in a quiet pill on lg+ */}
							<div className="hidden items-center lg:flex">
								<div
									className="flex items-center gap-1 rounded-full border border-quaternary/30 p-1"
									style={{
										background: 'linear-gradient(180deg, rgba(255,255,255,0.08) 0%, rgba(255,255,255,0.03) 35%, rgba(29,27,44,0.55) 100%)',
										boxShadow: '0 1px 0 0 rgba(255,255,255,0.10) inset, 0 0 0 1px rgba(255,255,255,0.04)',
									}}>
									{navItems.map((item) => (
										<Link key={item.key} href={item.href} className={['rounded-full px-4 py-1.5 font-bricolage text-[13px] transition-all duration-200', item.isActive ? 'bg-tertiary font-semibold text-background shadow-[0_0_18px_rgba(242,174,112,0.35)]' : 'font-medium text-secondary hover:bg-quaternary/30 hover:text-primary'].join(' ')}>
											{item.label}
										</Link>
									))}
								</div>
							</div>

							{/* Right: desktop auth buttons OR mobile hamburger */}
							<div className="flex items-center gap-2">
								{/* Desktop auth (hidden on mobile) */}
								<Link
									href="/login"
									className="hidden h-9 items-center justify-center rounded-lg border border-quaternary/80 bg-quaternary/20 px-4 text-[13px] font-semibold text-primary transition-all duration-500 hover:border-tertiary/40 hover:bg-tertiary/10 hover:text-tertiary active:scale-[0.98] md:inline-flex"
									style={{
										background: 'linear-gradient(180deg, rgba(255,255,255,0.08) 0%, rgba(255,255,255,0.03) 35%, rgba(29,27,44,0.55) 100%)',
										boxShadow: '0 1px 0 0 rgba(255,255,255,0.10) inset, 0 0 0 1px rgba(255,255,255,0.04)',
									}}>
									Sign in
								</Link>
								<Link href="/signup" className="hidden h-9 items-center justify-center rounded-lg bg-tertiary px-4 text-[13px] font-semibold text-background shadow-[0_0_18px_rgba(242,174,112,0.25)] transition-all duration-500 hover:bg-tertiary/90 hover:shadow-[0_0_24px_rgba(242,174,112,0.4)] active:scale-[0.98] md:inline-flex">
									Sign up
								</Link>

								{/* Mobile hamburger (hidden on desktop) */}
								<button type="button" onClick={handleMenuClick} aria-label="Toggle menu" className="flex h-9 w-9 items-center justify-center rounded-lg text-secondary transition hover:bg-quaternary/30 hover:text-primary md:hidden">
									{isMobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
								</button>
							</div>
						</nav>
					</div>

					{/* Mobile dropdown menu — same liquid-glass treatment */}
					{isMobileMenuOpen && (
						<div
							className="mt-2 overflow-hidden rounded-2xl border border-quaternary/30 bg-background/80 p-2 backdrop-blur-xl backdrop-saturate-150 md:hidden"
							style={{
								background: 'linear-gradient(180deg, rgba(255,255,255,0.08) 0%, rgba(255,255,255,0.03) 35%, rgba(29,27,44,0.55) 100%)',
								boxShadow: '0 1px 0 0 rgba(255,255,255,0.08) inset, 0 0 0 1px rgba(255,255,255,0.04), 0 8px 24px -8px rgba(0,0,0,0.5)',
							}}>
							<div className="flex flex-col gap-1">
								{navItems.map((item) => (
									<Link key={item.key} href={item.href} onClick={closeMobileMenu} className={['rounded-xl px-4 py-3 font-bricolage transition', item.isActive ? 'bg-tertiary text-[15px] font-semibold text-background shadow-[0_0_18px_rgba(242,174,112,0.35)]' : 'text-[14px] font-medium text-secondary hover:bg-quaternary/30 hover:text-primary'].join(' ')}>
										{item.label}
									</Link>
								))}

								<div className="mt-1 flex flex-col gap-2 border-t border-quaternary/30 p-2">
									<Link href="/login" onClick={closeMobileMenu} className="flex h-10 w-full items-center justify-center rounded-lg border border-quaternary/80 bg-quaternary/20 text-[13px] font-semibold text-primary transition-all duration-500 hover:border-tertiary/40 hover:bg-tertiary/10 hover:text-tertiary">
										Sign in
									</Link>
									<Link href="/signup" onClick={closeMobileMenu} className="flex h-10 w-full items-center justify-center rounded-lg bg-tertiary text-[13px] font-semibold text-background shadow-[0_0_18px_rgba(242,174,112,0.25)] transition-all duration-500 hover:bg-tertiary/90 hover:shadow-[0_0_24px_rgba(242,174,112,0.4)]">
										Sign up
									</Link>
								</div>
							</div>
						</div>
					)}
				</div>
			</Container>
		</header>
	);
};

export default Navbar;
