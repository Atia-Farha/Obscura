import Banner from '../../components/layouts/Banner';
import CtaSection from '../../components/layouts/CtaSection';

import Features from '../../components/layouts/Features';
import HowToUse from '../../components/layouts/HowToUse';
import Navbar from '../../components/layouts/Navbar';
import PreviewSection from '../../components/layouts/PreviewSection';
import PricingPart from '../../components/layouts/PricingPart';

export default function Home() {
	return (
		<>
			<Navbar />
			<Banner />
			<PreviewSection />
			<Features />
			<PricingPart />
			<HowToUse />
			<CtaSection />
		</>
	);
}
