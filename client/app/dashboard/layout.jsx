import { Toaster } from 'sonner';
import Sidebar from '../../components/dashboard/Sidebar';
import DashboardShell from '../../components/dashboard/DashboardShell';

export const metadata = {
	title: 'Dashboard · Obscura',
};

export default function DashboardLayout({ children }) {
	return (
		<div className="relative flex min-h-screen bg-background text-primary">
			{/* Page-level ambient gradients */}
			<div className="pointer-events-none fixed inset-0 -z-10">
				<div className="absolute -left-40 top-0 h-96 w-96 rounded-full bg-tertiary/8 blur-[120px]" />
				<div className="absolute right-0 top-1/3 h-96 w-96 rounded-full bg-tertiary/5 blur-[120px]" />
			</div>

			{/* Desktop sidebar (hidden on mobile) */}
			<Sidebar />

			{/* Main column — header + mobile drawer live here */}
			<div className="flex min-h-screen w-full flex-col lg:pl-64">
				<DashboardShell>{children}</DashboardShell>
			</div>

			<Toaster
				position="top-right"
				theme="dark"
				richColors
				closeButton
				toastOptions={{
					style: {
						background: '#1d1b2c',
						border: '1px solid rgba(242,174,112,0.25)',
						color: '#ffffff',
					},
					className: 'font-sans',
				}}
			/>
		</div>
	);
}
