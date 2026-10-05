'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import Container from './Container';
import Logo from '../ui/Logo';

const Navbar = ({ onMenuClick }) => {
	const pathname = usePathname();

	const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
	const [activeSection, setActiveSection] = useState('');
	const [isAtTop, setIsAtTop] = useState(true);

	useEffect(() => {
		const sections = ['preview', 'features', 'pricing'];

		const observer = new IntersectionObserver(
			(entries) => {
				const visibleSections = entries.filter((entry) => entry.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio);

				if (visibleSections.length > 0) {
					setActiveSection(`#${visibleSections[0].target.id}`);
				}
			},
			{
				rootMargin: '-100px 0px -50% 0px',
				threshold: [0.1, 0.25, 0.5],
			},
		);

		sections.forEach((id) => {
			const section = document.getElementById(id);

			if (section) {
				observer.observe(section);
			}
		});

		return () => {
			observer.disconnect();
		};
	}, []);

	useEffect(() => {
		if (pathname !== '/') {
			setActiveSection('');
		}
	}, [pathname]);

	useEffect(() => {
		const handleScroll = () => {
			setIsAtTop(window.scrollY < 100);
		};

		handleScroll();

		window.addEventListener('scroll', handleScroll);

		return () => {
			window.removeEventListener('scroll', handleScroll);
		};
	}, []);

	const handleMenuClick = () => {
		setIsMobileMenuOpen(!isMobileMenuOpen);

		if (onMenuClick) {
			onMenuClick();
		}
	};

	const closeMobileMenu = () => {
		setIsMobileMenuOpen(false);
	};

	const isHomeActive = pathname === '/' && isAtTop;

	return (
		<header className="fixed z-[9999] mt-2 w-full bg-background">
			<nav className="absolute w-full">
				<Container>
					<div className="flex items-center justify-between rounded-xl px-2 py-3 shadow-md backdrop-blur-lg dark:bg-background/80 dark:shadow-black/30">
						<div className="flex items-center gap-3">
							<button type="button" onClick={handleMenuClick} className="flex h-9 w-9 items-center justify-center rounded-full text-secondary transition hover:bg-[#211f30] hover:text-primary lg:hidden">
								{isMobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
							</button>

							<Link href="/" className="flex items-center gap-2">
								<Logo />
							</Link>
						</div>

						<div className="hidden items-center gap-7 md:flex">
							<Link href="/" onClick={() => setActiveSection('')} className={`font-bricolage transition ${isHomeActive ? 'text-[16px] font-bold text-tertiary' : 'text-[14px] font-normal text-primary hover:text-tertiary'}`}>
								Home
							</Link>

							<Link href="/#preview" className={`font-bricolage transition ${!isHomeActive && activeSection === '#preview' ? 'text-[16px] font-bold text-tertiary' : 'text-[14px] font-normal text-secondary hover:text-tertiary'}`}>
								Preview
							</Link>

							<Link href="/#features" className={`font-bricolage transition ${!isHomeActive && activeSection === '#features' ? 'text-[16px] font-bold text-tertiary' : 'text-[14px] font-normal text-secondary hover:text-tertiary'}`}>
								Features
							</Link>

							<Link href="/#pricing" className={`font-bricolage transition ${!isHomeActive && activeSection === '#pricing' ? 'text-[16px] font-bold text-tertiary' : 'text-[14px] font-normal text-secondary hover:text-tertiary'}`}>
								Pricing
							</Link>
						</div>

						<div className="hidden items-center gap-3 md:flex">
							<Link href="/signup" className="relative flex h-[40px] w-28 items-center justify-center overflow-hidden rounded-[10px] border border-primary bg-bg text-primary shadow-2xl transition-all before:absolute before:h-0 before:w-0 before:rounded-full before:bg-quaternary before:duration-500 before:ease-out hover:shadow-ordinary hover:before:h-56 hover:before:w-56">
								<span className="relative z-10">Sign Up</span>
							</Link>

							<Link href="/login" className="relative flex h-[40px] w-28 items-center justify-center overflow-hidden rounded-[10px] border border-primary bg-bg text-primary shadow-2xl transition-all before:absolute before:h-0 before:w-0 before:rounded-full before:bg-quaternary before:duration-500 before:ease-out hover:shadow-ordinary hover:before:h-56 hover:before:w-56">
								<span className="relative z-10">Log In</span>
							</Link>
						</div>
					</div>

					{isMobileMenuOpen && (
						<div className="mt-2 rounded-xl border border-[#343145] bg-[#151421] p-4 shadow-lg md:hidden">
							<div className="flex flex-col gap-2">
								<Link
									href="/"
									onClick={() => {
										setActiveSection('');
										closeMobileMenu();
									}}
									className={`rounded-lg px-4 py-3 font-bricolage transition ${isHomeActive ? 'bg-[#211f30] text-[16px] font-bold text-tertiary' : 'text-[14px] font-normal text-primary hover:bg-[#211f30] hover:text-tertiary'}`}>
									Home
								</Link>

								<Link href="/#preview" onClick={closeMobileMenu} className={`rounded-lg px-4 py-3 font-bricolage transition ${activeSection === '#preview' ? 'bg-[#211f30] text-[16px] font-bold text-tertiary' : 'text-[14px] font-normal text-secondary hover:bg-[#211f30] hover:text-tertiary'}`}>
									Preview
								</Link>

								<Link href="/#features" onClick={closeMobileMenu} className={`rounded-lg px-4 py-3 font-bricolage transition ${activeSection === '#features' ? 'bg-[#211f30] text-[16px] font-bold text-tertiary' : 'text-[14px] font-normal text-secondary hover:bg-[#211f30] hover:text-tertiary'}`}>
									Features
								</Link>

								<Link href="/#pricing" onClick={closeMobileMenu} className={`rounded-lg px-4 py-3 font-bricolage transition ${activeSection === '#pricing' ? 'bg-[#211f30] text-[16px] font-bold text-tertiary' : 'text-[14px] font-normal text-secondary hover:bg-[#211f30] hover:text-tertiary'}`}>
									Pricing
								</Link>

								<div className="mt-2 flex gap-2 border-t border-[#343145] pt-3">
									<Link href="/signup" onClick={closeMobileMenu} className="flex h-[40px] flex-1 items-center justify-center rounded-[10px] border border-primary bg-bg text-sm text-primary transition hover:bg-[#211f30]">
										Sign Up
									</Link>

									<Link href="/login" onClick={closeMobileMenu} className="flex h-[40px] flex-1 items-center justify-center rounded-[10px] border border-primary bg-bg text-sm text-primary transition hover:bg-[#211f30]">
										Log In
									</Link>
								</div>
							</div>
						</div>
					)}
				</Container>
			</nav>
		</header>
	);
};

export default Navbar;
