'use client';

import { UploadCloud, MousePointer2, Link2, Clock3, ShieldCheck, Files, ArrowUpRight, Zap } from 'lucide-react';

import Link from 'next/link';
import Container from '../../../components/layouts/Container';

const Features = () => {
	return (
		<main className="min-h-screen bg-background text-primary">
			<section className="relative overflow-hidden pt-28 pb-16 sm:pt-32 sm:pb-20 lg:pt-36 lg:pb-24">
				<div className="pointer-events-none absolute left-1/2 top-0 h-[420px] w-[420px] -translate-x-1/2 rounded-full bg-tertiary/10 blur-[120px]" />

				<div className="pointer-events-none absolute -left-40 top-40 h-[300px] w-[300px] rounded-full bg-[#5d4b9a]/10 blur-[100px]" />

				<div className="pointer-events-none absolute -right-40 top-20 h-[300px] w-[300px] rounded-full bg-[#3381bf]/10 blur-[100px]" />

				<Container>
					<div className="relative z-10 mx-auto max-w-[850px] text-center">
						<div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#343145] bg-[#211f30] px-3 py-1.5">
							<span className="h-1.5 w-1.5 rounded-full bg-tertiary shadow-[0_0_8px_rgba(255,174,105,0.8)]" />

							<span className="font-bricolage text-[11px] font-medium text-secondary sm:text-[12px]">Everything you need</span>
						</div>

						<h1 className="font-bricolage text-[32px] font-bold leading-[1.08] tracking-[-1.5px] text-primary sm:text-[42px] lg:text-[56px]">
							Powerful features.
							<span className="block bg-gradient-to-r from-ordinary to-primary bg-clip-text text-transparent">Simple control.</span>
						</h1>

						<p className="mx-auto mt-5 max-w-[620px] text-[13px] leading-6 text-secondary sm:text-[14px] sm:leading-7 lg:text-[15px]">Share your files without losing control. Upload, create temporary links, and decide exactly how your files can be accessed.</p>
					</div>
				</Container>
			</section>

			<section className="relative pb-10 sm:pb-12 lg:pb-16">
				<Container>
					<div className="grid gap-4 lg:grid-cols-3">
						<div className="group relative overflow-hidden rounded-2xl border border-[#343145] bg-[#151421] p-6 transition duration-300 hover:-translate-y-1 hover:border-[#4b465f] sm:p-7 lg:col-span-2">
							<div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-tertiary/10 blur-[70px] transition duration-500 group-hover:bg-tertiary/20" />

							<div className="relative z-10">
								<div className="flex items-start justify-between">
									<div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#343145] bg-[#211f30] text-tertiary">
										<UploadCloud size={21} />
									</div>

									<span className="font-bricolage text-[11px] text-[#67637d]">01</span>
								</div>

								<h2 className="mt-7 font-bricolage text-[21px] font-semibold text-primary sm:text-[23px]">Upload multiple files</h2>

								<p className="mt-2 max-w-[560px] text-[12px] leading-6 text-secondary sm:text-[13px]">Select multiple files at once or simply drag and drop them into your upload area. Keep everything together before generating your share link.</p>

								<div className="mt-7 rounded-xl border border-dashed border-[#454054] bg-[#0f0e17] p-5">
									<div className="flex flex-col items-center justify-center text-center">
										<div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#211f30] text-tertiary">
											<UploadCloud size={18} />
										</div>

										<p className="mt-3 text-[11px] font-medium text-primary">Drop your files here</p>

										<p className="mt-1 text-[10px] text-[#67637d]">Up to 250 MB total</p>
									</div>
								</div>
							</div>
						</div>

						<div className="group relative overflow-hidden rounded-2xl border border-[#343145] bg-[#151421] p-6 transition duration-300 hover:-translate-y-1 hover:border-[#4b465f] sm:p-7">
							<div className="pointer-events-none absolute -bottom-20 -right-16 h-48 w-48 rounded-full bg-[#3381bf]/10 blur-[70px]" />

							<div className="relative ">
								<div className="flex items-start justify-between">
									<div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#343145] bg-[#211f30] text-tertiary">
										<Link2 size={21} />
									</div>

									<span className="font-bricolage text-[11px] text-[#67637d]">02</span>
								</div>

								<h2 className="mt-7 font-bricolage text-[21px] font-semibold text-primary">Temporary links</h2>

								<p className="mt-2 text-[12px] leading-6 text-secondary sm:text-[13px]">Create a shareable link for your uploaded files and keep access under your control.</p>

								<div className="mt-7 flex items-center gap-3 rounded-xl border border-[#343145] bg-[#211f30] p-3">
									<div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#151421] text-tertiary">
										<Link2 size={15} />
									</div>

									<div className="min-w-0 flex-1">
										<div className="h-2 w-full max-w-[130px] rounded-full bg-[#454054]" />
										<div className="mt-2 h-1.5 w-20 rounded-full bg-[#343145]" />
									</div>

									<ArrowUpRight size={15} className="text-secondary" />
								</div>
							</div>
						</div>

						<div className="group relative overflow-hidden rounded-2xl border border-[#343145] bg-[#151421] p-6 transition duration-300 hover:-translate-y-1 hover:border-[#4b465f] sm:p-7">
							<div className="pointer-events-none absolute -left-20 -top-20 h-48 w-48 rounded-full bg-[#5d4b9a]/10 blur-[70px]" />

							<div className="relative z-10">
								<div className="flex items-start justify-between">
									<div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#343145] bg-[#211f30] text-tertiary">
										<Clock3 size={21} />
									</div>

									<span className="font-bricolage text-[11px] text-[#67637d]">03</span>
								</div>

								<h2 className="mt-7 font-bricolage text-[21px] font-semibold text-primary">Expiration control</h2>

								<p className="mt-2 text-[12px] leading-6 text-secondary sm:text-[13px]">Set an expiration time for your link with simple hours and minutes controls.</p>

								<div className="mt-7 flex gap-2">
									<div className="flex-1 rounded-lg border border-[#343145] bg-[#211f30] p-3">
										<span className="block text-[9px] text-[#67637d]">HOURS</span>
										<span className="mt-1 block text-[15px] font-semibold text-primary">02</span>
									</div>

									<div className="flex-1 rounded-lg border border-[#343145] bg-[#211f30] p-3">
										<span className="block text-[9px] text-[#67637d]">MINUTES</span>
										<span className="mt-1 block text-[15px] font-semibold text-primary">30</span>
									</div>
								</div>
							</div>
						</div>

						<div className="group relative overflow-hidden rounded-2xl border border-[#343145] bg-[#151421] p-6 transition duration-300 hover:-translate-y-1 hover:border-[#4b465f] sm:p-7">
							<div className="pointer-events-none absolute -right-20 -top-20 h-48 w-48 rounded-full bg-tertiary/10 blur-[70px]" />

							<div className="relative z-10">
								<div className="flex items-start justify-between">
									<div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#343145] bg-[#211f30] text-tertiary">
										<MousePointer2 size={21} />
									</div>

									<span className="font-bricolage text-[11px] text-[#67637d]">04</span>
								</div>

								<h2 className="mt-7 font-bricolage text-[21px] font-semibold text-primary">Link usage limits</h2>

								<p className="mt-2 text-[12px] leading-6 text-secondary sm:text-[13px]">Keep your link unlimited or define exactly how many times it can be used.</p>

								<div className="mt-7 flex items-center justify-between rounded-xl border border-[#343145] bg-[#211f30] p-3">
									<div>
										<span className="block text-[9px] text-[#67637d]">ALLOWED USES</span>

										<span className="mt-1 block text-[14px] font-semibold text-primary">Unlimited</span>
									</div>

									<div className="flex h-8 w-8 items-center justify-center rounded-lg bg-tertiary text-black">
										<Zap size={15} />
									</div>
								</div>
							</div>
						</div>

						<div className="group relative overflow-hidden rounded-2xl border border-[#343145] bg-[#151421] p-6 transition duration-300 hover:-translate-y-1 hover:border-[#4b465f] sm:p-7">
							<div className="pointer-events-none absolute -bottom-20 -left-16 h-48 w-48 rounded-full bg-[#3381bf]/10 blur-[70px]" />

							<div className="relative z-10">
								<div className="flex items-start justify-between">
									<div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#343145] bg-[#211f30] text-tertiary">
										<ShieldCheck size={21} />
									</div>

									<span className="font-bricolage text-[11px] text-[#67637d]">05</span>
								</div>

								<h2 className="mt-7 font-bricolage text-[21px] font-semibold text-primary">Controlled sharing</h2>

								<p className="mt-2 text-[12px] leading-6 text-secondary sm:text-[13px]">Share files through temporary links while keeping important access settings under your control.</p>

								<div className="mt-7 flex items-center gap-2">
									<div className="h-2 flex-1 rounded-full bg-[#343145]">
										<div className="h-2 w-[72%] rounded-full bg-tertiary" />
									</div>

									<span className="text-[10px] text-secondary">Controlled</span>
								</div>
							</div>
						</div>

						<div className="group relative overflow-hidden rounded-2xl border border-[#343145] bg-[#151421] p-6 transition duration-300 hover:-translate-y-1 hover:border-[#4b465f] sm:p-7 lg:col-span-2">
							<div className="pointer-events-none absolute -right-20 -bottom-24 h-64 w-64 rounded-full bg-[#5d4b9a]/10 blur-[90px]" />

							<div className="relative z-10 flex flex-col justify-between gap-7 sm:flex-row sm:items-center">
								<div className="max-w-[550px]">
									<div className="flex items-start justify-between sm:justify-start sm:gap-6">
										<div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#343145] bg-[#211f30] text-tertiary">
											<Files size={21} />
										</div>

										<span className="font-bricolage text-[11px] text-[#67637d] sm:hidden">06</span>
									</div>

									<h2 className="mt-6 font-bricolage text-[21px] font-semibold text-primary sm:text-[23px]">One simple workflow</h2>

									<p className="mt-2 text-[12px] leading-6 text-secondary sm:text-[13px]">Upload your files, configure your sharing rules, and generate a link. Everything stays inside one simple workflow.</p>
								</div>

								{/* Workflow */}
								<div className="flex items-center gap-2 sm:gap-3">
									<div className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#343145] bg-[#211f30] text-tertiary">
										<UploadCloud size={16} />
									</div>

									<div className="h-px w-5 bg-[#454054] sm:w-8" />

									<div className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#343145] bg-[#211f30] text-tertiary">
										<MousePointer2 size={16} />
									</div>

									<div className="h-px w-5 bg-[#454054] sm:w-8" />

									<div className="flex h-10 w-10 items-center justify-center rounded-lg bg-tertiary text-black">
										<Link2 size={16} />
									</div>
								</div>
							</div>
						</div>
					</div>
				</Container>
			</section>

			<section className="pb-14 sm:pb-16">
				<Container>
					<div className="relative overflow-hidden rounded-2xl border border-[#343145] bg-[#151421] px-6 py-10 text-center sm:px-10 sm:py-14">
						<div className="pointer-events-none absolute left-1/2 top-1/2 h-48 w-48 -translate-x-1/2 -translate-y-1/2 rounded-full bg-tertiary/10 blur-[90px]" />

						<div className="relative z-10">
							<h2 className="font-bricolage text-[25px] font-bold tracking-[-0.8px] text-primary sm:text-[32px]">Ready to share?</h2>

							<p className="mx-auto mt-2 max-w-[480px] text-[12px] leading-6 text-secondary sm:text-[13px]">Upload your files and create your first controlled sharing link.</p>

							<div className="mt-6">
								<Link href="/dashboard" className="inline-flex h-11 items-center justify-center gap-2 rounded-md bg-tertiary px-7 text-[12px] font-semibold text-black transition hover:bg-[#f5b77d] active:scale-[0.98] sm:text-[13px]">
									Go to Dashboard
									<ArrowUpRight size={15} />
								</Link>
							</div>
						</div>
					</div>
				</Container>
			</section>
		</main>
	);
};

export default Features;
