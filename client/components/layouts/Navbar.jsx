'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Bell, ChevronDown, Menu, User, Settings, LogOut, X } from 'lucide-react';
import { useState } from 'react';
import Container from './Container';

const Navbar = ({ onMenuClick }) => {
	const pathname = usePathname();
	const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

	const isActive = (href) => pathname === href;

	const handleMenuClick = () => {
		setIsMobileMenuOpen(!isMobileMenuOpen);

		if (onMenuClick) {
			onMenuClick();
		}
	};

	return (
		<header className="fixed w-full z-[9999] bg-background mt-2">
			<nav className="absolute w-full">
				<Container>
					<div className="flex justify-between items-center py-3 backdrop-blur-lg shadow-md rounded-xl dark:bg-background/80 dark:shadow-black/30 px-2">
						{/* LEFT */}
						<div className="flex items-center gap-3">
							{/* Mobile Menu Button */}
							<button type="button" onClick={handleMenuClick} className="flex h-9 w-9 items-center justify-center rounded-full text-secondary transition hover:bg-[#211f30] hover:text-primary lg:hidden">
								{isMobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
							</button>

							<Link href="/" className="flex items-center gap-2">
								<div className="flex h-8 w-8 items-center justify-center rounded-full border border-[#625d75]">
									<div className="flex h-4 w-4 items-center justify-center rounded-full border-2 border-tertiary">
										<div className="h-1.5 w-1.5 rounded-full bg-tertiary" />
									</div>
								</div>

								<span className="text-[14px] font-semibold tracking-[-0.2px] text-primary">OBSCURA</span>
							</Link>
						</div>

						<div className="hidden items-center gap-7 md:flex">
							<Link href="/" className={`font-bricolage transition ${isActive('/') ? 'text-[16px] font-bold text-tertiary' : 'text-[14px] font-normal text-primary hover:text-tertiary'}`}>
								Home
							</Link>

							<Link href="/features" className={`font-bricolage transition ${isActive('/features') ? 'text-[16px] font-bold text-tertiary' : 'text-[14px] font-normal text-secondary hover:text-tertiary'}`}>
								Features
							</Link>

							<Link href="/update" className={`font-bricolage transition ${isActive('/update') ? 'text-[16px] font-bold text-tertiary' : 'text-[14px] font-normal text-secondary hover:text-tertiary'}`}>
								Update
							</Link>

							<Link href="/pricing" className={`font-bricolage transition ${isActive('/pricing') ? 'text-[16px] font-bold text-tertiary' : 'text-[14px] font-normal text-secondary hover:text-tertiary'}`}>
								Pricing
							</Link>

							<Link href="/resources" className={`font-bricolage transition ${isActive('/resources') ? 'text-[16px] font-bold text-tertiary' : 'text-[14px] font-normal text-secondary hover:text-tertiary'}`}>
								Resources
							</Link>
						</div>

						<div>
							<Link href="/login" className="btn-primary">
								Log In
							</Link>
						</div>
					</div>

					{isMobileMenuOpen && (
						<div className="mt-2 rounded-xl border border-[#343145] bg-[#151421] p-4 shadow-lg md:hidden">
							<div className="flex flex-col gap-2">
								<Link href="/" onClick={() => setIsMobileMenuOpen(false)} className={`rounded-lg px-4 py-3 font-bricolage transition ${isActive('/') ? 'bg-[#211f30] text-[16px] font-bold text-tertiary' : 'text-[14px] font-normal text-primary hover:bg-[#211f30] hover:text-tertiary'}`}>
									Home
								</Link>

								<Link href="/features" onClick={() => setIsMobileMenuOpen(false)} className={`rounded-lg px-4 py-3 font-bricolage transition ${isActive('/features') ? 'bg-[#211f30] text-[16px] font-bold text-tertiary' : 'text-[14px] font-normal text-secondary hover:bg-[#211f30] hover:text-tertiary'}`}>
									Features
								</Link>

								<Link href="/update" onClick={() => setIsMobileMenuOpen(false)} className={`rounded-lg px-4 py-3 font-bricolage transition ${isActive('/update') ? 'bg-[#211f30] text-[16px] font-bold text-tertiary' : 'text-[14px] font-normal text-secondary hover:bg-[#211f30] hover:text-tertiary'}`}>
									Update
								</Link>

								<Link href="/pricing" onClick={() => setIsMobileMenuOpen(false)} className={`rounded-lg px-4 py-3 font-bricolage transition ${isActive('/pricing') ? 'bg-[#211f30] text-[16px] font-bold text-tertiary' : 'text-[14px] font-normal text-secondary hover:bg-[#211f30] hover:text-tertiary'}`}>
									Pricing
								</Link>

								<Link href="/resources" onClick={() => setIsMobileMenuOpen(false)} className={`rounded-lg px-4 py-3 font-bricolage transition ${isActive('/resources') ? 'bg-[#211f30] text-[16px] font-bold text-tertiary' : 'text-[14px] font-normal text-secondary hover:bg-[#211f30] hover:text-tertiary'}`}>
									Resources
								</Link>
							</div>
						</div>
					)}
				</Container>
			</nav>
		</header>
	);
};

export default Navbar;
