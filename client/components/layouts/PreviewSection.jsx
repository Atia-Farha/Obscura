import Image from 'next/image';
import Container from './Container';

const PreviewSection = () => {
	return (
		<section id="preview" className="relative overflow-hidden bg-background">
			<Container>
				<div className="pt-2 pb-8 sm:pt-4 sm:pb-10 lg:pt-6 lg:pb-16">
					<div className="relative mx-auto mt-2 w-full max-w-[1040px]">
						<div className="pointer-events-none absolute inset-x-[12%] top-12 -z-10 h-[60%] rounded-full bg-tertiary/15 blur-[120px]" />

						<div className="relative overflow-hidden rounded-2xl border border-quaternary/40 bg-input-bg shadow-[0_0_60px_rgba(242,174,112,0.10)] sm:rounded-3xl">
							<div className="overflow-hidden rounded-xl border border-quaternary/30">
								<Image src="/imagepreview.jpg" alt="Obscura dashboard showing active temporary shares with expiry and usage controls" width={1200} height={760} className="h-auto w-full" priority />
							</div>
						</div>
					</div>
				</div>
			</Container>
		</section>
	);
};

export default PreviewSection;
