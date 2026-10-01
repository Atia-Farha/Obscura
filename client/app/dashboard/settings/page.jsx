import SettingsClient from '../../../components/dashboard/SettingsClient';

export const metadata = {
	title: 'Settings · Obscura',
};

export default function SettingsPage() {
	return (
		<div className="space-y-8">
			<header className="space-y-2">
				<h1 className="font-bricolage text-[22px] font-bold tracking-tight text-tertiary sm:text-2xl">
					Account Settings
				</h1>
				<p className="text-[12px] text-secondary sm:text-sm">
					Manage your profile, update security credentials, and control account preferences.
				</p>
			</header>

			<SettingsClient />
		</div>
	);
}
