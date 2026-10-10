import Image from 'next/image';
import Link from 'next/link';

import Logo from '../components/ui/Logo';

export const metadata = {
	title: 'Page not found | Obscura',
	robots: {
		index: false,
		follow: false,
		nocache: true,
		googleBot: {
			index: false,
			follow: false,
		},
	},
};

export default function NotFound() {
	return (
		<div className="flex min-h-screen flex-col items-center justify-center bg-background px-6 text-center">
			<div className="pointer-events-none absolute inset-0 -z-10">
				<div className="absolute -left-40 top-0 h-96 w-96 rounded-full bg-tertiary/8 blur-[120px]" />
				<div className="absolute right-0 top-1/3 h-96 w-96 rounded-full bg-tertiary/5 blur-[120px]" />
			</div>

			<div className="relative mb-6 h-24 w-24 opacity-90">
				<Image src="/icons/icon.svg" alt="Obscura" width={96} height={96} className="h-full w-full object-contain" priority />
			</div>

			<p className="font-bricolage text-[64px] font-bold leading-none tracking-tight text-tertiary sm:text-[88px]">404</p>
			<h1 className="mt-2 font-bricolage text-[20px] font-semibold tracking-tight text-primary sm:text-2xl">This page is encrypted beyond recovery</h1>
			<p className="mt-3 max-w-sm text-[13px] text-secondary sm:text-sm">The link you followed may be broken, expired, or never existed. Let&apos;s get you back somewhere safe.</p>

			<div className="mt-8 flex items-center gap-3">
				<Link href="/" className="flex h-10 items-center rounded-lg border border-tertiary/40 bg-tertiary/10 px-5 text-[12px] font-semibold uppercase tracking-[0.18em] text-tertiary transition-colors duration-500 hover:bg-tertiary/20">
					Go home
				</Link>
				<Link href="/login" className="flex h-10 items-center rounded-lg border border-quaternary bg-quaternary/30 px-5 text-[12px] font-semibold uppercase tracking-[0.18em] text-primary transition-colors duration-500 hover:border-tertiary/40 hover:bg-quaternary/60 hover:text-tertiary">
					Sign in
				</Link>
			</div>

			<div className="mt-12">
				<Logo size="xl" />
			</div>
		</div>
	);
}
