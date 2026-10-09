import Link from 'next/link';
import { ShieldCheck, ArrowUpRight } from 'lucide-react';
import Container from './Container';
import Logo from '../ui/Logo';

const Footer = () => {
	return (
		<footer className="overflow-hidden bg-background">
			<Container>
				<div className="border-t border-[#343145] bg-background pt-10 md:pt-12 lg:pt-14">
					<div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-4 lg:gap-12 pb-6 sm:pb-8 lg:pb-10">
						<div className="sm:col-span-2 lg:col-span-2">
							<Link href="/" className="group inline-flex items-center gap-3">
								<Logo />
							</Link>

							<p className="mt-2 max-w-sm text-[13px] lg:text-[14px] leading-7 text-secondary">Your files. Your control. Share your files securely with flexible access settings and greater peace of mind.</p>

							<Link href="/signup" className="group mt-4 inline-flex items-center gap-2 text-sm font-medium text-tertiary transition-colors hover:text-white">
								Get started for free
								<ArrowUpRight size={16} className="transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
							</Link>
						</div>

						<div>
							<h3 className="font-bricolagetext-[18] font-semibold text-primary">Product</h3>

							<ul className="mt-5 space-y-4">
								<li>
									<Link href="/" className="text-sm text-secondary transition-colors hover:text-ordoinary">
										Home
									</Link>
								</li>
								<li>
									<Link href="#features" className="text-sm text-secondary transition-colors hover:text-ordinary">
										Features
									</Link>
								</li>
								<li>
									<Link href="#pricing" className="text-sm text-secondary transition-colors hover:text-ordinary">
										Pricing
									</Link>
								</li>
							</ul>
						</div>

						<div>
							<h3 className="font-bricolagetext-[18] font-semibold text-primary">Support</h3>

							<ul className="mt-5 space-y-4">
								<li>
									<Link href="/help" className="text-[12px] lg:text-[14px] text-secondary transition-colors hover:text-ordinary">
										Help Center
									</Link>
								</li>
								<li>
									<Link href="/contact" className="text-[12px] lg:text-[14px]text-secondary transition-colors hover:text-ordinary">
										Contact Us
									</Link>
								</li>
								<li>
									<Link href="/faq" className="text-[12px] lg:text-[14px]text-secondary transition-colors hover:text-ordinary">
										FAQs
									</Link>
								</li>
							</ul>
						</div>
					</div>

					<div className="flex flex-col gap-5 border-t border-[#343145] py-6 sm:flex-row sm:items-center sm:justify-between">
						<p className="text-xs leading-5 text-[#8f8ba4]">© {new Date().getFullYear()} Obscura. All rights reserved.</p>

						<div className="flex flex-wrap items-center gap-x-6 gap-y-3">
							<Link href="/privacy" className="text-[12px] lg:text-[14px]  text-secondary transition-colors hover:text-ordinary">
								Privacy Policy
							</Link>

							<Link href="/terms" className="text-[12px] lg:text-[14px] text-secondary transition-colors hover:text-ordinary">
								Terms of Service
							</Link>
						</div>
					</div>
				</div>
			</Container>
		</footer>
	);
};

export default Footer;
