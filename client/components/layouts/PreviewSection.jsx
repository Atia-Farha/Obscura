import Image from 'next/image';
import Container from '../layouts/Container';

const PreviewSection = () => {
	return (
		<section id="preview" className="bg-background relative overflow-hidden">
			<Container>
				<div className="pt-6 sm:pt-8 lg:pt-10 pb-6 sm:pb-8 lg:pb-16">
					<div className="relative mx-auto mt-6 w-full max-w-[950px]">
						<div className="absolute inset-x-[10%] top-10 -z-10 h-[70%] rounded-full bg-indigo-500/20 blur-[100px]" />

						<div className="overflow-hidden rounded-2xl border border-[#302e40] bg-[#0f0e17] shadow-[0_0_80px_rgba(99,102,241,0.12)] sm:rounded-3xl">
							<div className="overflow-hidden rounded-xl border border-[#302e40]/70">
								<Image src="/imagepreview.jpg" alt="OBSCURA secure file sharing dashboard" width={1000} height={700} className="h-auto w-full" priority />
							</div>
						</div>
					</div>
				</div>
			</Container>
		</section>
	);
};

export default PreviewSection;
