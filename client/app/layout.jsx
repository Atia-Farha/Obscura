import { Bricolage_Grotesque, Instrument_Sans } from 'next/font/google';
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
	title: 'Obscura',
	description: 'Zero-Knowledge-Oriented Encrypted File Sharing via Secure Temporary Links',
};

export default function RootLayout({ children }) {
	return (
		<html lang="en" className={`${bricolage.variable} ${instrument.variable} h-full antialiased`} suppressHydrationWarning>
			<body className="min-h-full flex flex-col" suppressHydrationWarning>
				<SWRProvider>{children}</SWRProvider>
			</body>
		</html>
	);
}
