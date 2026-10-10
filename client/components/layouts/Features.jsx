'use client';

import { Clock3, Files, Link2, ShieldCheck, TimerReset } from 'lucide-react';
import Container from './Container';

const Feature = () => {
	return (
		<section id="features" className="bg-background">
			<Container>
				<div className="border-b border-quaternary/30 py-12 sm:py-16 lg:py-20">
					<div className="mx-auto max-w-[700px] text-center">
						<h2 className="font-bricolage text-[30px] font-bold leading-[1.1] tracking-[-1.2px] text-primary sm:text-[38px] lg:text-[46px]">
							Everything you need to send a<span className="block text-tertiary">file privately.</span>
						</h2>

						<p className="mx-auto mt-4 max-w-[580px] text-[14px] leading-6 text-secondary sm:text-[15px] sm:leading-7">Client-side encryption, temporary links, account-free recipient access, configurable expiry, manual revocation, and a dashboard for every share.</p>
					</div>

					{/* Bento grid: 6 cells, asymmetric layout with rhythm, varied tile sizes */}
					<div className="mt-10 grid gap-4 lg:mt-14 lg:grid-cols-6 lg:grid-rows-2 lg:gap-5">
						{/* Cell 1: Large hero feature - zero-knowledge client-side encryption (spans 3 cols x 2 rows) */}
						<div className="group relative overflow-hidden rounded-2xl border border-quaternary/40 bg-input-bg p-7 sm:p-9 lg:col-span-3 lg:row-span-2 lg:p-11">
							<div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-tertiary/15 blur-[90px]" />
							<div className="pointer-events-none absolute -left-16 -bottom-16 h-44 w-44 rounded-full bg-tertiary/[0.06] blur-[70px]" />

							<div className="relative z-10 flex h-full flex-col">
								<div className="mb-6 flex h-11 w-11 items-center justify-center rounded-lg border border-quaternary/50 bg-background text-tertiary">
									<ShieldCheck size={19} strokeWidth={1.7} />
								</div>

								<span className="text-[11px] font-medium uppercase tracking-[0.18em] text-tertiary/90">Zero-knowledge protection</span>

								<h3 className="mt-2 font-bricolage text-[24px] font-semibold leading-tight text-primary sm:text-[28px] lg:text-[32px]">Files are protected before they leave your device.</h3>

								<p className="mt-4 max-w-[440px] text-[13px] leading-6 text-secondary sm:text-[14px]">Encryption and integrity verification run in your browser first. The server only ever stores protected content, so your plaintext stays out of someone else&apos;s infrastructure.</p>

								<div className="mt-auto flex flex-wrap items-center gap-2 pt-8">
									<span className="rounded-full border border-quaternary/40 bg-background/40 px-3 py-1 text-[11px] text-secondary">Client-side encryption</span>
									<span className="rounded-full border border-quaternary/40 bg-background/40 px-3 py-1 text-[11px] text-secondary">Integrity verified</span>
									<span className="rounded-full border border-quaternary/40 bg-background/40 px-3 py-1 text-[11px] text-secondary">No plaintext on server</span>
								</div>
							</div>
						</div>

						{/* Cell 2: Account-free recipient access (3 cols, 1 row) */}
						<div className="group relative overflow-hidden rounded-2xl border border-quaternary/40 bg-input-bg p-7 sm:p-8 lg:col-span-3 lg:p-9">
							<div className="pointer-events-none absolute -right-16 -top-16 h-44 w-44 rounded-full bg-tertiary/[0.08] blur-[70px]" />

							<div className="relative z-10">
								<div className="mb-5 flex h-11 w-11 items-center justify-center rounded-lg border border-quaternary/50 bg-background text-tertiary">
									<Files size={19} strokeWidth={1.7} />
								</div>

								<span className="text-[11px] font-medium uppercase tracking-[0.18em] text-tertiary/90">Account-free recipients</span>
								<h3 className="mt-2 font-bricolage text-[20px] font-semibold leading-tight text-primary sm:text-[22px]">One link. No sign-up on the other side.</h3>
								<p className="mt-2 max-w-[420px] text-[13px] leading-6 text-secondary sm:text-[14px]">Recipients open the link, the content decrypts locally in their browser, and the original file downloads. They never need an Obscura account.</p>
							</div>
						</div>

						{/* Cell 3: Configurable link controls (3 cols, 1 row) */}
						<div className="group relative overflow-hidden rounded-2xl border border-quaternary/40 bg-input-bg p-7 sm:p-8 lg:col-span-3 lg:p-9">
							<div className="pointer-events-none absolute -left-16 -bottom-16 h-44 w-44 rounded-full bg-tertiary/[0.08] blur-[70px]" />

							<div className="relative z-10">
								<div className="mb-5 flex h-11 w-11 items-center justify-center rounded-lg border border-quaternary/50 bg-background text-tertiary">
									<Link2 size={19} strokeWidth={1.7} />
								</div>

								<span className="text-[11px] font-medium uppercase tracking-[0.18em] text-tertiary/90">Configurable link controls</span>
								<h3 className="mt-2 font-bricolage text-[20px] font-semibold leading-tight text-primary sm:text-[22px]">Cap the number of times a link can open.</h3>
								<p className="mt-2 max-w-[420px] text-[13px] leading-6 text-secondary sm:text-[14px]">Set the exact number of allowed downloads per share. When the limit is reached, the link is invalidated automatically.</p>
							</div>
						</div>
					</div>

					{/* Second band: 3 cells, asymmetric split */}
					<div className="mt-4 grid gap-4 sm:gap-5 lg:grid-cols-3">
						{/* Auto-expiry band (1/3 width) */}
						<div className="group relative overflow-hidden rounded-2xl border border-quaternary/40 bg-input-bg p-7 sm:p-8 lg:p-9">
							<div className="pointer-events-none absolute -right-16 -top-16 h-40 w-40 rounded-full bg-tertiary/[0.10] blur-[70px]" />

							<div className="relative z-10">
								<div className="mb-5 flex h-11 w-11 items-center justify-center rounded-lg border border-quaternary/50 bg-background text-tertiary">
									<TimerReset size={19} strokeWidth={1.7} />
								</div>

								<span className="text-[11px] font-medium uppercase tracking-[0.18em] text-tertiary/90">Auto expiry</span>
								<h3 className="mt-2 font-bricolage text-[18px] font-semibold leading-tight text-primary sm:text-[20px]">Self-destructs on schedule.</h3>
								<p className="mt-2 text-[13px] leading-6 text-secondary sm:text-[14px]">Choose an expiration that fits your plan. The link stops working the moment that window closes.</p>
							</div>
						</div>

						{/* Dashboard & revocation band (1/3 width) */}
						<div className="group relative overflow-hidden rounded-2xl border border-quaternary/40 bg-input-bg p-7 sm:p-8 lg:p-9">
							<div className="pointer-events-none absolute -left-16 -bottom-16 h-40 w-40 rounded-full bg-tertiary/[0.08] blur-[70px]" />

							<div className="relative z-10">
								<div className="mb-5 flex h-11 w-11 items-center justify-center rounded-lg border border-quaternary/50 bg-background text-tertiary">
									<ShieldCheck size={19} strokeWidth={1.7} />
								</div>

								<span className="text-[11px] font-medium uppercase tracking-[0.18em] text-tertiary/90">Dashboard & revocation</span>
								<h3 className="mt-2 font-bricolage text-[18px] font-semibold leading-tight text-primary sm:text-[20px]">Kill a share at any time.</h3>
								<p className="mt-2 text-[13px] leading-6 text-secondary sm:text-[14px]">Manage every active share from one place. Revoke manually, check status, and audit access activity.</p>
							</div>
						</div>

						{/* Activity log band (1/3 width) */}
						<div className="group relative overflow-hidden rounded-2xl border border-quaternary/40 bg-input-bg p-7 sm:p-8 lg:p-9">
							<div className="pointer-events-none absolute -right-16 -bottom-16 h-40 w-40 rounded-full bg-tertiary/[0.10] blur-[70px]" />

							<div className="relative z-10">
								<div className="mb-5 flex h-11 w-11 items-center justify-center rounded-lg border border-quaternary/50 bg-background text-tertiary">
									<Clock3 size={19} strokeWidth={1.7} />
								</div>

								<span className="text-[11px] font-medium uppercase tracking-[0.18em] text-tertiary/90">Sharing activity</span>
								<h3 className="mt-2 font-bricolage text-[18px] font-semibold leading-tight text-primary sm:text-[20px]">See when a link is opened.</h3>
								<p className="mt-2 text-[13px] leading-6 text-secondary sm:text-[14px]">Every access is logged in your dashboard so you always know the current state of a share.</p>
							</div>
						</div>
					</div>
				</div>
			</Container>
		</section>
	);
};

export default Feature;
