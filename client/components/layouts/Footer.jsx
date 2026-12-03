import Link from 'next/link';
import Container from './Container';
import Logo from '../ui/Logo';

const productLinks = [
	{ label: 'Features', href: '/#features' },
	{ label: 'How to use', href: '/#how-to-use' },
	{ label: 'Pricing', href: '/#pricing' },
	{ label: 'FAQ', href: '/#faq' },
];

const accountLinks = [
	{ label: 'Sign in', href: '/login' },
	{ label: 'Sign up', href: '/signup' },
];

const Footer = () => {
	return (
		<footer className="overflow-hidden bg-background">
			<Container>
				<div className="pt-12 sm:pt-14 lg:pt-16">
					<div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-4 lg:gap-12 pb-8">
						<div className="sm:col-span-2 lg:col-span-2">
							<Link href="/" className="inline-flex items-center">
								<Logo size="lg" />
							</Link>

							<p className="mt-4 max-w-sm text-[13px] leading-6 text-secondary sm:text-[14px]">A zero-knowledge oriented encrypted file sharing platform. Built for people who care about their data privacy.</p>
						</div>

						<div>
							<h3 className="font-bricolage text-[14px] font-semibold uppercase tracking-[0.18em] text-primary">Product</h3>

							<ul className="mt-5 space-y-3">
								{productLinks.map((item) => (
									<li key={item.label}>
										<Link href={item.href} className="text-[13px] font-medium text-primary transition-colors duration-500 hover:text-tertiary sm:text-[14px]">
											{item.label}
										</Link>
									</li>
								))}
							</ul>
						</div>

						<div>
							<h3 className="font-bricolage text-[14px] font-semibold uppercase tracking-[0.18em] text-primary">Account</h3>

							<ul className="mt-5 space-y-3">
								{accountLinks.map((item) => (
									<li key={item.label}>
										<Link href={item.href} className="text-[13px] font-medium text-primary transition-colors duration-500 hover:text-tertiary sm:text-[14px]">
											{item.label}
										</Link>
									</li>
								))}
							</ul>
						</div>
					</div>

					<div className="flex items-center justify-center border-t border-quaternary/30 py-6">
						<p className="text-center text-[12px] leading-5 text-secondary sm:text-[13px]">© {new Date().getFullYear()} Obscura. All rights reserved.</p>
					</div>
				</div>
			</Container>
		</footer>
	);
};

export default Footer;
