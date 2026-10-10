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
		default: 'Obscura',
		template: '%s · Obscura',
	},
	description: 'Zero-Knowledge-Oriented Encrypted File Sharing via Secure Temporary Links',
	applicationName: 'Obscura',
	icons: {
		icon: [
			{ url: '/icons/icon.svg', type: 'image/svg+xml' },
			{ url: '/favicon.ico', sizes: 'any' },
		],
		apple: '/icons/icon.png',
	},
	openGraph: {
		title: 'Obscura',
		description: 'Zero-Knowledge-Oriented Encrypted File Sharing via Secure Temporary Links',
		siteName: 'Obscura',
		images: [
			{
				url: '/icons/icon.png',
				width: 1200,
				height: 1200,
				alt: 'Obscura',
			},
		],
		locale: 'en_US',
		type: 'website',
	},
	twitter: {
		card: 'summary',
		title: 'Obscura',
		description: 'Zero-Knowledge-Oriented Encrypted File Sharing via Secure Temporary Links',
		images: ['/icons/icon.png'],
	},
};

export default function RootLayout({ children }) {
	return (
		<html lang="en" className={`${bricolage.variable} ${instrument.variable} h-full antialiased`} suppressHydrationWarning>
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
