'use client';

import Link from 'next/link';
import { ArrowUpRight, Upload } from 'lucide-react';
import Container from './Container';

const Banner = () => {
	return (
		<section id="banner" className="bg-background">
			<Container>
				<div className="border-b border-[#343145] pt-10 pb-5 sm:pt-6 sm:pb-4 lg:pt-20 lg:pb-14">
					<div className="relative overflow-hidden rounded-2xl border border-[#343145] bg-[#151421] px-5 py-10 sm:px-8 sm:py-14 lg:px-12 lg:py-16">
						<div className="pointer-events-none absolute -right-20 -top-20 h-56 w-56 rounded-full bg-tertiary/10 blur-3xl" />

						<div className="text-center">
							<div className=" w-full">
								<div className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#343145] bg-[#211f30] px-3 py-1.5">
									<span className="h-1.5 w-1.5 rounded-full bg-tertiary" />

									<span className="text-[11px] font-medium text-secondary sm:text-[12px]">Secure file sharing</span>
								</div>

								<h1 className="font-bricolage text-primary text-[30px] font-bold leading-[1.1] tracking-[-1.2px]  sm:text-[38px] lg:text-[46px]">
									Secure sharing with anyone,
									<span className="block text-primary">anywhere.</span>
								</h1>

								<p className="mx-auto mt-4 max-w-[560px] text-center text-[14px] leading-6 text-secondary sm:text-[14px] sm:leading-7 lg:text-[15px]">Upload your files, create a secure temporary link, and control how many times it can be used and when it expires.</p>

								<div className="mt-8 flex justify-center gap-4 sm:mt-10">
									<Link href="/signup" className="inline-flex h-12 min-w-[200px] items-center justify-center gap-2 rounded-md bg-ordinary px-8 text-[12px] font-semibold text-primary transition hover:bg-ordinary/90 active:scale-[0.98] sm:h-13 sm:min-w-[220px] sm:px-10 sm:text-[13px]">
										<Upload size={17} />
										Start Sharing Now
									</Link>
								</div>

								<div className="mt-6 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-center text-[10px] text-[#67637d] sm:text-[11px]">
									<span>Encrypted file sharing</span>

									<span className="h-1 w-1 rounded-full bg-[#67637d]" />

									<span>Temporary links</span>

									<span className="h-1 w-1 rounded-full bg-[#67637d]" />

									<span>Up to 250 MB</span>
								</div>
							</div>
						</div>
					</div>
				</div>
			</Container>
		</section>
	);
};

export default Banner;
