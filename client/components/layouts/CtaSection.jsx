import Link from 'next/link';
import { ArrowUpRight, ShieldCheck } from 'lucide-react';
import Container from './Container';

const CtaSection = () => {
	return (
		<section className="relative overflow-hidden bg-background">
			<Container>
				<div className="border-b border-quaternary/30 py-12 sm:py-16 lg:py-20">
					{/* Outlined card — theme-color border, no fill */}
					<div className="relative rounded-2xl border border-tertiary/40 bg-transparent px-6 py-12 sm:px-10 sm:py-14 lg:px-14 lg:py-16">
						<div className="mx-auto flex max-w-3xl flex-col items-center text-center">
							<div className="mx-auto mb-5 inline-flex w-fit items-center gap-2 rounded-full border border-quaternary/60 bg-input-bg/80 px-3.5 py-1.5">
								<ShieldCheck size={13} strokeWidth={2} className="text-tertiary" />
								<span className="text-[11px] font-medium text-secondary sm:text-[12px]">Privacy-first by design</span>
							</div>

							<h2 className="font-bricolage text-[30px] font-bold leading-[1.1] tracking-[-1.2px] text-primary sm:text-[38px] lg:text-[46px]">
								Protect. Share. <span className="text-tertiary">Disappear.</span>
							</h2>

							<p className="mx-auto mt-4 max-w-xl text-[14px] leading-6 text-secondary sm:text-[15px] sm:leading-7">Create an account, protect a file in your browser, and hand over a temporary link you control. No permanent cloud storage, no permanent exposure.</p>

							<div className="mt-8 flex w-full max-w-[360px] flex-col items-stretch justify-center gap-3 sm:mt-9 sm:w-auto sm:max-w-none sm:flex-row sm:items-center">
								<Link href="/signup" className="group flex h-12 w-full items-center justify-center gap-1.5 rounded-lg bg-tertiary px-6 text-[13px] font-semibold text-background shadow-[0_0_24px_rgba(242,174,112,0.25)] transition-all duration-500 hover:bg-tertiary/90 hover:shadow-[0_0_32px_rgba(242,174,112,0.4)] active:scale-[0.98] sm:w-auto sm:min-w-[220px] sm:px-10">
									Start sharing free
									<ArrowUpRight size={16} strokeWidth={2} className="transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
								</Link>

								<Link href="#features" className="flex h-12 w-full items-center justify-center gap-1.5 rounded-lg border border-quaternary/80 bg-quaternary/20 px-6 text-[13px] font-semibold text-primary transition-all duration-500 hover:border-tertiary/40 hover:bg-quaternary/40 hover:text-tertiary active:scale-[0.98] sm:w-auto sm:px-6">
									Learn more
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
