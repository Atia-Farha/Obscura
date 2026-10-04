import Banner from '../../components/layouts/Banner';
import Features from '../../components/layouts/Features';
import Navbar from '../../components/layouts/Navbar';
import PreviewSection from '../../components/layouts/PreviewSection';

export default function Home() {
	return (
		<>
			<Navbar />
			<Banner />
			<PreviewSection />
			<Features />
		</>
	);
}
