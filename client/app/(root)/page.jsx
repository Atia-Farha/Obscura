import Banner from '../../components/layouts/Banner';
import CtaSection from '../../components/layouts/CtaSection';

import Faq from '../../components/layouts/Faq';
import Features from '../../components/layouts/Features';
import HowToUse from '../../components/layouts/HowToUse';
import Navbar from '../../components/layouts/Navbar';
import PricingPart from '../../components/layouts/PricingPart';
import Footer from '../../components/layouts/Footer';

export default function Home() {
	return (
		<>
			<Navbar />
			<Banner />
			<Features />
			<HowToUse />
			<PricingPart />
			<Faq />
			<CtaSection />
			<Footer />
		</>
	);
}
