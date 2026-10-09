import Link from 'next/link';
import { ArrowUpRight, ShieldCheck, LockKeyhole, CheckCircle2 } from 'lucide-react';
import Container from './Container';

const CtaSection = () => {
	return (
		<section className="overflow-hidden bg-background">
			<Container>
				<div className="border-t border-[#343145] md:py-16 lg:py-16">
					<div className="relative mx-auto flex max-w-3xl flex-col items-center text-center">
						<div className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#343145] bg-[#211f30] px-4 py-2">
							<ShieldCheck size={16} className="text-tertiary" />
							<span className="text-[14px] text-secondary">Your privacy, your rules</span>
						</div>

						<h2 className="font-bricolage text-3xl font-bold leading-10 tracking-tight text-primary md:text-5xl lg:text-5xl">
							Your files. Your <span className="block text-tertiary">control.</span>
						</h2>

						<p className="mt-4 max-w-xl text-[12px] lg:text-[14px] leading-5 text-[#a5a2b7] ">Share what matters. Protect what’s yours. Create secure file-sharing links with the flexibility to control how your files are accessed.</p>

						<div className="mt-6 flex w-full flex-col justify-center gap-3 sm:w-auto sm:flex-row">
							<Link href="/signup" className="group font-bricolage inline-flex items-center justify-center gap-2 rounded-xl bg-tertiary px-6 py-3.5 text-sm font-semibold text-background transition-all duration-300 hover:-translate-y-1 hover:bg-tertiary/80">
								Start Sharing Securely
								<ArrowUpRight size={18} className="transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
							</Link>

							<Link href="#features" className="font-bricolage inline-flex items-center justify-center gap-2 rounded-xl border border-primary bg-tertiary/80 px-6 py-3.5 text-sm font-semibold text-background transition-all duration-300 hover:border-primary/50 hover:bg-transparent hover:text-primary">
								Explore Features
							</Link>
						</div>

						<div className="mt-10 flex flex-wrap items-center justify-center gap-x-6 gap-y-3 text-xs text-[#a5a2b7] sm:text-sm">
							<span className="inline-flex items-center gap-2">
								<CheckCircle2 size={15} className="text-tertiary" />
								Custom link expiration
							</span>

							<span className="inline-flex items-center gap-2">
								<LockKeyhole size={15} className="text-tertiary" />
								Access control
							</span>
						</div>
					</div>
				</div>
			</Container>
		</section>
	);
};

export default CtaSection;
