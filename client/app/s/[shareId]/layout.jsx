export const metadata = {
	title: 'Shared File | Obscura',
	robots: {
		index: false,
		follow: false,
		nocache: true,
		googleBot: {
			index: false,
			follow: false,
			noarchive: true,
			nosnippet: true,
		},
	},
};

export default function ShareLayout({ children }) {
	return <>{children}</>;
}
