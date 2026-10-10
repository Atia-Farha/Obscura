export const signupMetadata = {
	title: 'Sign Up | Obscura',
	description: 'Create your free Obscura account and start sharing files with zero-knowledge end-to-end encryption. Protect files before upload, share through temporary secure links, and let recipients download without creating an account. No credit card required.',
	keywords: ['sign up', 'create account', 'register', 'free account', 'encrypted file sharing', 'zero-knowledge file sharing', 'temporary file sharing', 'private file transfer', 'secure file sharing', 'free encrypted sharing'],
	openGraph: {
		title: 'Sign Up | Obscura - Start Sharing Encrypted Files',
		description: 'Create your free Obscura account. Start sharing files with zero-knowledge end-to-end encryption. Temporary secure links with automatic expiration. No credit card required.',
		url: 'https://obscura-share.vercel.app/signup',
		siteName: 'Obscura',
		images: [
			{
				url: '/images/og-signup.png',
				width: 1200,
				height: 630,
				alt: 'Sign Up for Obscura - Zero-Knowledge Encrypted File Sharing',
			},
		],
		locale: 'en_US',
		type: 'website',
	},
	twitter: {
		card: 'summary_large_image',
		title: 'Sign Up | Obscura - Start Sharing Encrypted Files',
		description: 'Create your free Obscura account. Start sharing files with zero-knowledge end-to-end encryption. No credit card required.',
		images: ['/images/og-signup.png'],
	},
	alternates: {
		canonical: 'https://obscura-share.vercel.app/signup',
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

export const signupStructuredData = {
	'@context': 'https://schema.org',
	'@type': 'SignUpAction',
	name: 'Sign Up for Obscura',
	description: 'Create your Obscura account to start sharing files with zero-knowledge end-to-end encryption.',
	url: 'https://obscura-share.vercel.app/signup',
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
