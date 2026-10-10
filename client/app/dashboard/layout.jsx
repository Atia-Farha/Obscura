import { AuthGuard } from '../../components/auth/AuthGuard';
import DashboardShell from '../../components/dashboard/DashboardShell';
import Sidebar from '../../components/dashboard/Sidebar';

export const metadata = {
	title: 'Dashboard | Obscura',
	robots: {
		index: false,
		follow: false,
		nocache: true,
		googleBot: {
			index: false,
			follow: false,
			noimageindex: true,
		},
	},
};

export default function DashboardLayout({ children }) {
	return (
		<AuthGuard>
			<div className="relative flex min-h-screen bg-background text-primary">
				<div className="pointer-events-none fixed inset-0 -z-10">
					<div className="absolute -left-40 top-0 h-96 w-96 rounded-full bg-tertiary/8 blur-[120px]" />
					<div className="absolute right-0 top-1/3 h-96 w-96 rounded-full bg-tertiary/5 blur-[120px]" />
				</div>

				<Sidebar />

				<div className="flex min-h-screen w-full flex-col lg:pl-64">
					<DashboardShell>{children}</DashboardShell>
				</div>
			</div>
		</AuthGuard>
	);
}
