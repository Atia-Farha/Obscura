'use client';

import Link from 'next/link';
import { ArrowUpRight, Upload } from 'lucide-react';
import Container from './Container';

const Banner = () => {
	return (
		<section className="bg-background pt-10 pb-5 sm:pt-6 sm:pb-4 lg:pt-16 lg:pb-6">
			<Container>
				<div className="relative overflow-hidden rounded-2xl border border-[#343145] bg-[#151421] px-5 py-10 sm:px-8 sm:py-14 lg:px-12 lg:py-16">
					<div className="pointer-events-none absolute -right-20 -top-20 h-56 w-56 rounded-full bg-tertiary/10 blur-3xl" />

					<div className="pointer-events-none absolute -bottom-24 -left-20 h-56 w-56 rounded-full bg-[#5d4b9a]/10 blur-3xl" />
					<div className="grid grid-cols-1 gap-8 md:grid-cols-2">
						<div className="relative z-10 w-full">
							<div className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#343145] bg-[#211f30] px-3 py-1.5">
								<span className="h-1.5 w-1.5 rounded-full bg-tertiary" />

								<span className="text-[11px] font-medium text-secondary sm:text-[12px]">Secure file sharing</span>
							</div>

							<h1 className="font-bricolage bg-gradient-to-r from-ordinary to-primary bg-clip-text text-[30px] font-bold leading-[1.1] tracking-[-1.2px] text-transparent sm:text-[38px] lg:text-[46px]">
								Share files securely.
								<span className="block bg-gradient-to-r from-ordinary to-primary bg-clip-text text-transparent">Keep control.</span>
							</h1>

							<p className="mt-4 max-w-[560px] text-[14px] leading-6 text-secondary sm:text-[14px] sm:leading-7 lg:text-[15px]">Upload your files, create a secure temporary link, and control how many times it can be used and when it expires.</p>

							<div className="mt-7 flex flex-col gap-3 sm:flex-row">
								<Link href="#upload" className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-tertiary px-5 text-[12px] font-semibold text-black transition hover:bg-[#f5b77d] active:scale-[0.98] sm:h-11 sm:text-[13px]">
									<Upload size={15} />
									Upload Files
								</Link>

								<Link href="/links" className="inline-flex h-10 items-center justify-center gap-2 rounded-md border border-[#343145] bg-[#211f30] px-5 text-[12px] font-medium text-primary transition hover:border-[#817a9e] sm:h-11 sm:text-[13px]">
									My Links
									<ArrowUpRight size={14} />
								</Link>
							</div>

							<div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-[10px] text-[#67637d] sm:text-[11px]">
								<span>Encrypted file sharing</span>

								<span className="h-1 w-1 rounded-full bg-[#67637d]" />

								<span>Temporary links</span>

								<span className="h-1 w-1 rounded-full bg-[#67637d]" />

								<span>Up to 250 MB</span>
							</div>
						</div>
					</div>
				</div>
			</Container>
		</section>
	);
};

export default Banner;
