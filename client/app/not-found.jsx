import Link from 'next/link';

import AuthShell, { AuthShellHeading } from '../components/layouts/AuthShell';

export const metadata = {
	title: 'Page not found | Obscura',
	robots: {
		index: false,
		follow: false,
		nocache: true,
		googleBot: {
			index: false,
			follow: false,
		},
	},
};

export default function NotFound() {
	return (
		<AuthShell>
			<AuthShellHeading title="Page not found" description="The link you followed may be broken, expired, or never existed." />
			<div className="mt-6">
				<Link href="/" className="btn-primary w-full">
					Go home
				</Link>
			</div>
		</AuthShell>
	);
}
