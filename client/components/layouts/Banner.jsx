'use client';

import Image from 'next/image';
import Link from 'next/link';
import { ShieldCheck, Upload } from 'lucide-react';

const Banner = () => {
	return (
		<section id="banner" className="relative overflow-hidden bg-background">
			<div className="relative mx-auto w-full max-w-[1440px] px-4 pb-6 pt-28 sm:px-6 sm:pb-8 sm:pt-32 lg:px-8 lg:pb-10 lg:pt-40 xl:px-10">
				<div className="relative z-10 mx-auto max-w-[820px] text-center">
					<div className="mx-auto mb-5 inline-flex w-fit items-center gap-2 rounded-full border border-quaternary/60 bg-input-bg/80 px-3.5 py-1.5">
						<ShieldCheck size={13} strokeWidth={2} className="text-tertiary" />
						<span className="text-[11px] font-medium text-secondary sm:text-[12px]">Zero-knowledge file transfer</span>
					</div>

					<h1 className="mx-auto max-w-[920px] font-bricolage text-[34px] font-bold leading-[1.05] tracking-[-1.2px] text-primary sm:text-[46px] lg:text-[60px]">
						Encrypted on your device.
						<span className="block text-tertiary">Decrypts in theirs.</span>
					</h1>

					<p className="mx-auto mt-5 max-w-[620px] text-[14px] leading-6 text-secondary sm:text-[15px] sm:leading-7">Obscura is a temporary, zero-knowledge file transfer platform. Your file is encrypted in the browser before upload, the server stores only the encrypted version, and only your link can decrypt it on the other side.</p>

					<div className="mt-8 flex w-full flex-col items-stretch justify-center gap-3 sm:mt-9 sm:w-auto sm:flex-row sm:items-center">
						<Link href="/signup" className="flex h-12 w-full items-center justify-center gap-1.5 rounded-lg bg-tertiary px-6 text-[13px] font-semibold text-background shadow-[0_0_24px_rgba(242,174,112,0.25)] transition-all duration-500 hover:bg-tertiary/90 hover:shadow-[0_0_32px_rgba(242,174,112,0.4)] active:scale-[0.98] sm:w-auto sm:min-w-[220px] sm:px-10">
							<Upload size={17} strokeWidth={2} />
							Start sharing for free
						</Link>

						<Link href="#how-to-use" className="flex h-12 w-full items-center justify-center gap-1.5 rounded-lg border border-quaternary/80 bg-quaternary/20 px-6 text-[13px] font-semibold text-primary transition-all duration-500 hover:border-tertiary/40 hover:bg-quaternary/40 hover:text-tertiary active:scale-[0.98] sm:w-auto sm:px-6">
							See how to share
						</Link>
					</div>
				</div>
			</div>

			<div className="relative z-0 sm:mx-auto sm:max-w-[1080px] sm:px-4 sm:pb-14 lg:px-6 lg:pb-16">
				<div
					className="relative overflow-hidden rounded-xl border border-quaternary/40 bg-input-bg"
					style={{
						boxShadow: '0 -30px 120px -40px rgba(242,174,112,0.50), 0 -20px 70px -20px rgba(242,174,112,0.45)',
					}}>
					<picture>
						<source srcSet="/images/desktop-preview.avif" type="image/avif" />
						<source srcSet="/images/desktop-preview.webp" type="image/webp" />
						<Image src="/images/desktop-preview.png" alt="Obscura dashboard showing active temporary shares with expiry and usage controls" width={1280} height={800} className="h-auto w-full" priority fetchPriority="high" quality={100} sizes="(max-width: 640px) 100vw, (max-width: 1024px) 100vw, 1080px" placeholder="empty" loading="eager" decoding="sync" />
					</picture>
				</div>
			</div>
		</section>
	);
};

export default Banner;
