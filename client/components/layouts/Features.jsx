'use client';

import Link from 'next/link';
import { ArrowUpRight, ShieldCheck, Link2, Clock3, Files } from 'lucide-react';
import Container from './Container';

const Feature = () => {
	return (
		<section className="bg-background pb-14 md:pb-16 lg:pb-20 ">
			<Container>
				<div className="border-t border-[#302e40] pt-8 sm:pt-10 lg:pt-12">
					<div className="mx-auto max-w-[700px] text-center ">
						<div className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#343145] bg-[#211f30] px-3 py-1.5">
							<span className="h-1.5 w-1.5 rounded-full bg-tertiary" />

							<span className="text-[11px] font-medium text-secondary sm:text-[12px]">Powerful features</span>
						</div>

						<h2 className="font-bricolage text-[30px] font-bold leading-[1.1] tracking-[-1.2px] text-primary sm:text-[38px] lg:text-[46px]">
							Everything you need.
							<span className="block bg-gradient-to-r from-ordinary to-primary bg-clip-text text-transparent">Nothing you don't.</span>
						</h2>

						<p className="mx-auto mt-4 max-w-[560px] text-[14px] leading-6 text-secondary sm:text-[14px] sm:leading-7 lg:text-[15px]">Share files with confidence while keeping complete control over who can access them, how often, and for how long.</p>
					</div>

					<div className="mt-12 grid overflow-hidden rounded-2xl border border-[#302e40] bg-[#151421] lg:grid-cols-2">
						<div className="group relative min-h-[300px] overflow-hidden border-b border-[#302e40] p-7 sm:p-9 lg:border-r lg:p-10">
							<div className="pointer-events-none absolute -left-20 -top-20 h-48 w-48 rounded-full bg-tertiary/10 blur-[80px] transition-all duration-500 group-hover:bg-tertiary/20" />

							<div className="relative z-10">
								<div className="mb-6 flex h-11 w-11 items-center justify-center rounded-lg border border-[#343145] bg-[#211f30] text-tertiary">
									<Files size={19} />
								</div>

								<h3 className="font-bricolage text-[22px] font-semibold leading-tight text-ordinary/80 sm:text-[25px]">Share files without limits.</h3>

								<p className="mt-4 max-w-[390px] text-[13px] leading-6 text-secondary sm:text-[14px]">Upload multiple files at once with drag-and-drop support. Keep everything organized in one secure place.</p>

								<div className="absolute bottom-[-25px] right-[-20px] w-[190px] rotate-[-4deg] rounded-xl border border-[#343145] bg-[#211f30] p-3 opacity-70 transition-all duration-500 group-hover:translate-y-[-8px] group-hover:rotate-[-2deg] group-hover:opacity-100">
									<div className="mb-2 flex items-center gap-2">
										<div className="h-5 w-5 rounded bg-tertiary/20" />
										<div className="h-2 w-16 rounded bg-[#67637d]/50" />
									</div>

									<div className="h-1.5 w-full rounded-full bg-[#343145]" />

									<div className="mt-2 flex gap-2">
										<div className="h-1.5 w-10 rounded-full bg-tertiary/60" />
										<div className="h-1.5 w-16 rounded-full bg-[#67637d]/40" />
									</div>
								</div>
							</div>
						</div>

						<div className="group relative min-h-[300px] overflow-hidden border-b border-[#302e40] p-7 sm:p-9 lg:p-10">
							<div className="pointer-events-none absolute -right-20 -top-20 h-48 w-48 rounded-full bg-[#5d4b9a]/15 blur-[80px] transition-all duration-500 group-hover:bg-[#5d4b9a]/25" />

							<div className="relative z-10">
								<div className="mb-6 flex h-11 w-11 items-center justify-center rounded-lg border border-[#343145] bg-[#211f30] text-tertiary">
									<Link2 size={19} />
								</div>

								<h3 className="font-bricolage w-[280px] text-[22px] font-semibold leading-tight text-ordinary/80 sm:text-[25px]">One link Complete control.</h3>

								<p className="mt-4 max-w-[390px] text-[13px] leading-6 text-secondary sm:text-[14px]">Create secure temporary links and decide exactly how many times each link can be used.</p>

								{/* Mini UI */}
								<div className="absolute bottom-[-25px] right-[-20px] w-[190px] rotate-[4deg] rounded-xl border border-[#343145] bg-[#211f30] p-3 opacity-70 transition-all duration-500 group-hover:translate-y-[-8px] group-hover:rotate-[2deg] group-hover:opacity-100">
									<div className="mb-3 flex items-center justify-between">
										<span className="text-[9px] text-secondary">Secure link</span>

										<Link2 size={12} className="text-tertiary" />
									</div>

									<div className="rounded-md border border-[#343145] bg-[#151421] px-2 py-2 text-[8px] text-secondary">obscura.link/x7Kp92</div>

									<div className="mt-2 flex justify-between text-[8px]">
										<span className="text-secondary">Uses</span>
										<span className="text-tertiary">Unlimited</span>
									</div>
								</div>
							</div>
						</div>

						<div className="group relative min-h-[300px] overflow-hidden border-b border-[#302e40] p-7 sm:p-9 lg:border-b-0 lg:border-r lg:p-10">
							<div className="pointer-events-none absolute -bottom-20 -left-20 h-48 w-48 rounded-full bg-tertiary/10 blur-[80px] transition-all duration-500 group-hover:bg-tertiary/20" />

							<div className="relative z-10">
								<div className="mb-6 flex h-11 w-11 items-center justify-center rounded-lg border border-[#343145] bg-[#211f30] text-tertiary">
									<Clock3 size={19} />
								</div>

								<h3 className="font-bricolage text-[22px] font-semibold leading-tight text-ordinary/80 sm:text-[25px]">Files that expire automatically.</h3>

								<p className="mt-4 max-w-[390px] text-[13px] leading-6 text-secondary sm:text-[14px]">Set an expiration time up to 12 hours and let your shared files disappear automatically.</p>
							</div>
						</div>

						<div className="group relative min-h-[300px] overflow-hidden p-7 sm:p-9 lg:p-10">
							<div className="pointer-events-none absolute -bottom-20 -right-20 h-48 w-48 rounded-full bg-[#5d4b9a]/15 blur-[80px] transition-all duration-500 group-hover:bg-[#5d4b9a]/25" />

							<div className="relative z-10">
								<div className="mb-6 flex h-11 w-11 items-center justify-center rounded-lg border border-[#343145] bg-[#211f30] text-tertiary">
									<ShieldCheck size={19} />
								</div>

								<h3 className="font-bricolage text-[22px] font-semibold leading-tight text-ordinary/80 sm:text-[25px]">Built around your privacy.</h3>

								<p className="mt-4 max-w-[390px] text-[13px] leading-6 text-secondary sm:text-[14px]">Designed around secure sharing, temporary access, and keeping your files under your control.</p>
							</div>
						</div>
					</div>

					<div className="mt-8 flex justify-center">
						<Link href="/features" className="group inline-flex h-12 items-center justify-center gap-2 rounded-md bg-tertiary px-7 text-[13px] font-semibold text-black transition-all duration-300 hover:bg-ordinary hover:shadow-[0_0_30px_rgba(249,115,22,0.25)] active:scale-[0.98]">
							Explore All Features
							<ArrowUpRight size={17} className="transition-transform duration-300 group-hover:translate-x-1 group-hover:-translate-y-1" />
						</Link>
					</div>
				</div>
			</Container>
		</section>
	);
};

export default Feature;
