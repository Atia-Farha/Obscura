// Share page
import ShareForm from '../../../components/share/ShareForm';

export const metadata = {
	title: 'Share · Obscura',
};

export default function SharePage() {
	return (
		<div className="space-y-8">
			<header className="space-y-2">
				<h1 className="font-bricolage text-[22px] font-bold tracking-tight text-tertiary sm:text-2xl">Share files securely</h1>
				<p className="text-[12px] text-secondary sm:text-sm">Drop your files, set the rules, and we&apos;ll hand you a temporary encrypted link. Nothing is stored on our servers once it expires.</p>
			</header>

			<ShareForm />
		</div>
	);
}
