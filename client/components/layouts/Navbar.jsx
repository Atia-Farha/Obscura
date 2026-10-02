'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Bell, ChevronDown, Menu, User, Settings, LogOut } from 'lucide-react';
import { useState } from 'react';
import Container from './Container';

const Navbar = ({ onMenuClick }) => {
	const pathname = usePathname();
	const [isProfileOpen, setIsProfileOpen] = useState(false);

	const isActive = (href) => pathname === href;

	return (
		<header className="fixed w-full z-[9999] bg-background">
			<nav className="absolute w-full">
				<Container>
					<div className="flex justify-between items-center py-3 backdrop-blur-lg shadow-md rounded-xl dark:bg-background/80 dark:shadow-black/30 px-2">
						{/* LEFT */}
						<div className="flex items-center gap-3">
							<button type="button" onClick={onMenuClick} className="flex h-9 w-9 items-center justify-center rounded-full text-secondary transition hover:bg-[#211f30] hover:text-primary lg:hidden">
								<Menu size={18} />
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

						{/* NAVIGATION */}
						<div className="hidden items-center gap-7 md:flex">
							<Link href="/" className={`font-bricolage transition ${isActive('/') ? 'text-[16px] font-bold text-tertiary' : 'text-[14px] font-normal text-primary hover:text-tertiary'}`}>
								Home
							</Link>

							<Link href="/dashboard" className={`font-bricolage transition ${isActive('/dashboard') ? 'text-[16px] font-bold text-tertiary' : 'text-[14px] font-normal text-secondary hover:text-tertiary'}`}>
								Dashboard
							</Link>

							<Link href="/links" className={`font-bricolage transition ${isActive('/links') ? 'text-[16px] font-bold text-tertiary' : 'text-[14px] font-normal text-secondary hover:text-tertiary'}`}>
								My Links
							</Link>

							<Link href="/files" className={`font-bricolage transition ${isActive('/files') ? 'text-[16px] font-bold text-tertiary' : 'text-[14px] font-normal text-secondary hover:text-tertiary'}`}>
								Files
							</Link>

							<Link href="/settings" className={`font-bricolage transition ${isActive('/settings') ? 'text-[16px] font-bold text-tertiary' : 'text-[14px] font-normal text-secondary hover:text-tertiary'}`}>
								Settings
							</Link>
						</div>

						<div className="flex items-center gap-1.5 sm:gap-2">
							<button type="button" className="relative flex h-9 w-9 items-center justify-center rounded-full text-secondary transition hover:bg-[#211f30] hover:text-primary">
								<Bell size={16} />

								<span className="absolute right-[8px] top-[7px] h-1.5 w-1.5 rounded-full bg-tertiary" />
							</button>

							<div className="relative">
								<button type="button" onClick={() => setIsProfileOpen(!isProfileOpen)} className="flex h-9 items-center gap-2 rounded-full border border-[#343145] bg-background/10 px-2.5 transition hover:border-[#4b465f]">
									<div className="flex h-6 w-6 items-center justify-center rounded-full bg-tertiary text-[12px] font-semibold text-black">H</div>

									<span className="hidden text-[14px] font-medium text-primary sm:block">Hamim</span>

									<ChevronDown size={13} className={`hidden text-secondary transition-transform sm:block ${isProfileOpen ? 'rotate-180' : ''}`} />
								</button>

								{isProfileOpen && (
									<div className="absolute right-0 top-12 w-[210px] overflow-hidden rounded-xl border border-[#343145] bg-[#151421] p-1.5 shadow-xl">
										{/* User Info */}
										<div className="border-b border-[#343145] px-3 py-3">
											<p className="text-[16px] font-bricolage font-semibold text-primary">Hamim Sardar</p>

											<p className="mt-0.5 truncate text-[14px] text-secondary">hamim@example.com</p>
										</div>

										<Link href="/profile" onClick={() => setIsProfileOpen(false)} className="mt-1 flex items-center gap-3 rounded-lg px-3 py-2.5 text-[14px] text-secondary transition hover:bg-[#211f30] hover:text-primary">
											<User size={15} />
											<span>Profile</span>
										</Link>

										<Link href="/settings" onClick={() => setIsProfileOpen(false)} className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-[14px] text-secondary transition hover:bg-[#211f30] hover:text-primary">
											<Settings size={15} />
											<span>Settings</span>
										</Link>

										<button type="button" onClick={() => setIsProfileOpen(false)} className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-[14px] text-red-400 transition hover:bg-red-500/10">
											<LogOut size={15} />
											<span>Logout</span>
										</button>
									</div>
								)}
							</div>
						</div>
					</div>
				</Container>
			</nav>
		</header>
	);
};

export default Navbar;
