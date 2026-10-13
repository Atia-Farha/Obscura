import { Suspense } from 'react';
import OverviewClient from '../../components/dashboard/OverviewClient';
import PaymentSuccessBanner from '../../components/dashboard/PaymentSuccessBanner';

export default function DashboardPage() {
	return (
		<>
			<Suspense>
				<PaymentSuccessBanner />
			</Suspense>
			<OverviewClient />
		</>
	);
}
