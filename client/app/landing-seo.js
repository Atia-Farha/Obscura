export const landingMetadata = {
	title: 'Obscura | Zero-Knowledge Encrypted Temporary File Sharing',
	description: 'Send files privately with end-to-end encryption. Zero-knowledge architecture means even we cannot read your files. Temporary links, usage limits, automatic expiration. No recipient account required. Free tier available.',
	keywords: ['zero-knowledge file sharing', 'end-to-end encrypted file transfer', 'temporary file sharing', 'private file sharing', 'encrypted file sharing platform', 'secure temporary links', 'client-side encryption', 'file expiration', 'usage limits', 'no account required', 'privacy-focused file transfer', 'encrypted cloud alternative', 'secure file sharing', 'file sharing with expiration', 'zero-knowledge encryption', 'encrypted file upload', 'ephemeral file sharing', 'secure file transfer', 'private file transfer', 'encrypted file download'],
	openGraph: {
		title: 'Obscura | Zero-Knowledge Encrypted Temporary File Sharing',
		description: 'Send files privately with end-to-end encryption. Zero-knowledge architecture means even we cannot read your files. Temporary links with automatic expiration. No recipient account required.',
		url: 'https://obscura-share.vercel.app',
		siteName: 'Obscura',
		images: [
			{
				url: '/images/og-image.png',
				width: 1200,
				height: 630,
				alt: 'Obscura - Zero-Knowledge Encrypted Temporary File Sharing',
			},
		],
		locale: 'en_US',
		type: 'website',
	},
	twitter: {
		card: 'summary_large_image',
		title: 'Obscura | Zero-Knowledge Encrypted Temporary File Sharing',
		description: 'Send files privately with end-to-end encryption. Zero-knowledge architecture means even we cannot read your files. Temporary links with automatic expiration.',
		images: ['/images/og-image.png'],
	},
	alternates: {
		canonical: 'https://obscura-share.vercel.app',
	},
	robots: {
		index: true,
		follow: true,
		googleBot: {
			index: true,
			follow: true,
			'max-video-preview': -1,
			'max-image-preview': 'large',
			'max-snippet': -1,
		},
	},
};

export const landingStructuredData = {
	'@context': 'https://schema.org',
	'@type': 'WebApplication',
	name: 'Obscura',
	applicationCategory: 'SecurityApplication',
	applicationSubCategory: 'File Sharing',
	operatingSystem: 'Web Browser',
	description: 'Zero-knowledge encrypted temporary file sharing platform. Protect files before upload, share through temporary secure links with configurable expiration and usage limits. Recipients do not need an account.',
	url: 'https://obscura-share.vercel.app',
	image: 'https://obscura-share.vercel.app/images/og-image.png',
	screenshot: 'https://obscura-share.vercel.app/images/desktop-preview.png',
	offers: [
		{
			'@type': 'Offer',
			name: 'Free Tier',
			price: '0',
			priceCurrency: 'USD',
			description: '250 MB max share size, 12 hours expiration, 3 active shares',
		},
		{
			'@type': 'Offer',
			name: 'Pro Tier',
			price: '12',
			priceCurrency: 'USD',
			description: '2 GB max share size, 7 days expiration, 25 active shares',
		},
		{
			'@type': 'Offer',
			name: 'Ultra Tier',
			price: '29',
			priceCurrency: 'USD',
			description: '5 GB max share size, 30 days expiration, 75 active shares',
		},
	],
	featureList: ['Zero-knowledge end-to-end encryption', 'Client-side file protection before upload', 'Temporary secure sharing links', 'Configurable expiration periods', 'Configurable usage limits', 'Automatic share invalidation', 'Manual share revocation', 'Account-free recipient access', 'Local recipient decryption', 'Multiple file sharing', 'Arbitrary file type support', 'Integrity and authenticity verification', 'Automatic data cleanup', 'Tier-based resource limits', 'Share management dashboard', 'Sharing activity analytics', 'Rate limiting and bot protection', 'Secure encrypted transport'],
	audience: {
		'@type': 'PeopleAudience',
		audienceType: 'Individuals, Students, Developers, Professionals',
		description: 'Users who need temporary private file transfer rather than permanent cloud storage',
	},
	keywords: 'zero-knowledge, end-to-end encryption, temporary file sharing, private file transfer, secure sharing, encrypted file upload, ephemeral sharing',
};
