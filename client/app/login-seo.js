export const loginMetadata = {
	title: 'Sign In | Obscura',
	description: 'Sign in to your Obscura account to manage your temporary encrypted file shares. Monitor share status, configure expiration and usage limits, and revoke active shares through your secure dashboard.',
	keywords: ['sign in', 'login', 'access account', 'manage shares', 'encrypted file sharing', 'zero-knowledge', 'share management', 'share dashboard', 'secure file sharing'],
	openGraph: {
		title: 'Sign In | Obscura - Access Your Encrypted Shares',
		description: 'Sign in to your Obscura account to manage your temporary encrypted file shares. Monitor share status and configure access controls.',
		url: 'https://obscura-share.vercel.app/login',
		siteName: 'Obscura',
		images: [
			{
				url: '/images/og-login.png',
				width: 1200,
				height: 630,
				alt: 'Sign In to Obscura - Manage Your Encrypted File Shares',
			},
		],
		locale: 'en_US',
		type: 'website',
	},
	twitter: {
		card: 'summary_large_image',
		title: 'Sign In | Obscura - Access Your Encrypted Shares',
		description: 'Sign in to your Obscura account to manage your temporary encrypted file shares and configure access controls.',
		images: ['/images/og-login.png'],
	},
	alternates: {
		canonical: 'https://obscura-share.vercel.app/login',
	},
	robots: {
		index: true,
		follow: true,
		googleBot: {
			index: true,
			follow: true,
		},
	},
};

export const loginStructuredData = {
	'@context': 'https://schema.org',
	'@type': 'LoginAction',
	name: 'Sign In to Obscura',
	description: 'Access your Obscura account to manage temporary encrypted file shares.',
	url: 'https://obscura-share.vercel.app/login',
	target: 'https://obscura-share.vercel.app/dashboard',
	isPartOf: {
		'@type': 'WebApplication',
		name: 'Obscura',
		applicationCategory: 'SecurityApplication',
		applicationSubCategory: 'File Sharing',
		description: 'Zero-knowledge encrypted temporary file sharing platform',
		url: 'https://obscura-share.vercel.app',
	},
};
