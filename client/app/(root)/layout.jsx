import StructuredData from '../StructuredData';
import { landingMetadata, landingStructuredData } from '../landing-seo';

export const metadata = landingMetadata;

export default function RootLayout({ children }) {
	return (
		<>
			<StructuredData data={landingStructuredData} />
			{children}
		</>
	);
}
