'use client';

import { useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';

export default function Error({ error, reset }) {
	useEffect(() => {
		console.error('App error boundary caught:', error);
	}, [error]);

	return (
		<div className="flex min-h-screen flex-col items-center justify-center bg-background px-6 text-center">
			<div className="relative mb-6 h-20 w-20 opacity-90">
				<Image src="/icons/icon.svg" alt="Obscura" width={80} height={80} className="h-full w-full object-contain" priority />
			</div>

			<p className="font-bricolage text-[44px] font-bold leading-none tracking-tight text-tertiary sm:text-[56px]">Something broke</p>
			<h1 className="mt-2 font-bricolage text-[16px] font-semibold tracking-tight text-primary sm:text-lg">An unexpected error occurred</h1>
			<p className="mt-3 max-w-md text-[12px] text-secondary sm:text-sm">{error?.message ?? 'Please try again. If the problem persists, return to safety.'}</p>

			<div className="mt-8 flex items-center gap-3">
				<button type="button" onClick={reset} className="flex h-10 items-center rounded-lg border border-tertiary/40 bg-tertiary/10 px-5 text-[12px] font-semibold uppercase tracking-[0.18em] text-tertiary transition-colors duration-500 hover:bg-tertiary/20">
					Try again
				</button>
				<Link href="/" className="flex h-10 items-center rounded-lg border border-quaternary bg-quaternary/30 px-5 text-[12px] font-semibold uppercase tracking-[0.18em] text-primary transition-colors duration-500 hover:border-tertiary/40 hover:bg-quaternary/60 hover:text-tertiary">
					Go home
				</Link>
			</div>
		</div>
	);
}
