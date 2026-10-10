import { Bricolage_Grotesque, Instrument_Sans } from 'next/font/google';
import { Toaster } from 'sonner';

import { SWRProvider } from '../components/providers/SWRProvider';
import './globals.css';

const bricolage = Bricolage_Grotesque({
	variable: '--font-bricolage',
	subsets: ['latin'],
});

const instrument = Instrument_Sans({
	variable: '--font-instrument',
	subsets: ['latin'],
	weight: '400',
});

export const metadata = {
	title: {
		default: 'Obscura | Zero-Knowledge Encrypted Temporary File Sharing',
		template: '%s',
	},
	description: 'Zero-knowledge encrypted temporary file sharing platform. Protect files before upload, share through temporary secure links with configurable expiration and usage limits. Recipients do not need an account.',
	applicationName: 'Obscura',
	keywords: ['zero-knowledge file sharing', 'end-to-end encrypted file transfer', 'temporary file sharing', 'private file sharing', 'encrypted file sharing platform', 'secure temporary links', 'client-side encryption', 'file expiration', 'usage limits', 'no account required', 'privacy-focused file transfer', 'encrypted cloud alternative', 'secure file sharing', 'file sharing with expiration', 'zero-knowledge encryption', 'encrypted file upload', 'ephemeral file sharing', 'secure file transfer', 'private file transfer', 'encrypted file download'],
	authors: [{ name: 'Obscura' }],
	creator: 'Obscura',
	publisher: 'Obscura',
	category: 'Security',
	classification: 'File Sharing',
	formatDetection: {
		email: false,
		address: false,
		telephone: false,
	},
	icons: {
		icon: [
			{ url: '/icons/icon.svg', type: 'image/svg+xml' },
			{ url: '/favicon.ico', sizes: 'any' },
		],
		apple: '/icons/icon.png',
	},
	openGraph: {
		title: 'Obscura | Zero-Knowledge Encrypted Temporary File Sharing',
		description: 'Zero-knowledge encrypted temporary file sharing. Protect files before upload, share through temporary secure links with automatic expiration. No recipient account required.',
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
		description: 'Zero-knowledge encrypted temporary file sharing. Protect files before upload, share through temporary secure links with automatic expiration.',
		images: ['/images/og-image.png'],
	},
};

export const viewport = {
	themeColor: '#0a0a0a',
	width: 'device-width',
	initialScale: 1,
	maximumScale: 5,
	userScalable: true,
	colorScheme: 'dark',
};

export default function RootLayout({ children }) {
	return (
		<html lang="en" className={`${bricolage.variable} ${instrument.variable} h-full antialiased`} suppressHydrationWarning>
			<head>
				<link rel="preload" as="image" href="/images/desktop-preview.webp" type="image/webp" fetchPriority="high" />
			</head>
			<body className="min-h-full flex flex-col bg-background" suppressHydrationWarning>
				<SWRProvider>{children}</SWRProvider>
				<Toaster
					position="top-right"
					theme="dark"
					richColors
					closeButton
					toastOptions={{
						style: {
							background: 'var(--input-bg)',
							border: '1px solid rgba(242,174,112,0.25)',
							color: '#ffffff',
						},
						className: 'font-sans',
						success: {
							style: {
								background: 'var(--input-bg)',
								border: '1px solid var(--tertiary)',
								color: 'var(--tertiary)',
							},
						},
						error: {
							style: {
								border: '1px solid rgb(239, 68, 68)',
								color: 'rgb(239, 68, 68)',
							},
						},
					}}
				/>
			</body>
		</html>
	);
}
