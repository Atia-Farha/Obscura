import StructuredData from '../StructuredData';
import { signupMetadata, signupStructuredData } from '../signup-seo';

export const metadata = signupMetadata;

export default function SignupLayout({ children }) {
	return (
		<>
			<StructuredData data={signupStructuredData} />
			{children}
		</>
	);
}
