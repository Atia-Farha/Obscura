import Link from 'next/link';
import { ShieldCheck } from 'lucide-react';
import Container from './Container';

const CtaSection = () => {
	return (
		<section className="relative overflow-hidden bg-background">
			<Container>
				<div className="border-b border-quaternary/30 py-12 sm:py-16 lg:py-20">
					<div className="relative overflow-hidden rounded-3xl border border-tertiary/40 bg-gradient-to-b from-input-bg/90 via-input-bg/70 to-background/90 p-8 backdrop-blur-xl sm:p-12 lg:p-16">
						<div className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-tertiary/[0.08] blur-[90px]" />
						<div className="pointer-events-none absolute -bottom-20 -left-20 h-72 w-72 rounded-full bg-tertiary/[0.08] blur-[90px]" />

						<div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-tertiary/70 to-transparent" />

						<div className="relative z-10 mx-auto flex max-w-3xl flex-col items-center text-center">
							<div className="mx-auto mb-5 inline-flex w-fit items-center gap-2 rounded-full border border-quaternary/60 bg-input-bg/80 px-3.5 py-1.5">
								<ShieldCheck size={13} strokeWidth={2} className="text-tertiary" />
								<span className="text-[11px] font-medium text-secondary sm:text-[12px]">Built for Privacy & Temporary Sharing</span>
							</div>

							<h2 className="font-bricolage text-[32px] font-bold leading-[1.08] tracking-[-1.2px] text-primary sm:text-[42px] lg:text-[52px]">
								Protect. Share. <span className="text-tertiary">Disappear.</span>
							</h2>

							<p className="mx-auto mt-4 max-w-xl text-[14px] leading-6 text-secondary sm:text-[16px] sm:leading-7">Create an account, encrypt your files in your browser, and share a self-destructing link you control. Zero permanent cloud storage, zero exposure.</p>

							<div className="mt-8 flex w-full max-w-[360px] flex-col items-stretch justify-center gap-3.5 sm:mt-10 sm:w-auto sm:max-w-none sm:flex-row sm:items-center">
								<Link href="/signup" className="flex h-12 w-full items-center justify-center gap-1.5 rounded-lg bg-tertiary px-6 text-[13px] font-semibold text-background shadow-[0_0_24px_rgba(242,174,112,0.25)] transition-all duration-500 hover:bg-tertiary/90 hover:shadow-[0_0_32px_rgba(242,174,112,0.4)] active:scale-[0.98] sm:w-auto sm:px-10">
									Get started now
								</Link>

								<Link href="#features" className="flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-quaternary/80 bg-input-bg/80 px-7 text-[14px] font-semibold text-primary transition-all duration-500 hover:border-tertiary/40 hover:bg-quaternary/40 hover:text-tertiary active:scale-[0.98] sm:w-auto">
									Explore features
								</Link>
							</div>
						</div>
					</div>
				</div>
			</Container>
		</section>
	);
};

export default CtaSection;
