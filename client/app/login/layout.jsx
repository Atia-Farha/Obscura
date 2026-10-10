import StructuredData from '../StructuredData';
import { loginMetadata, loginStructuredData } from '../login-seo';

export const metadata = loginMetadata;

export default function LoginLayout({ children }) {
	return (
		<>
			<StructuredData data={loginStructuredData} />
			{children}
		</>
	);
}
