'use client';

import dynamic from 'next/dynamic';
import ShareFormSkeleton from './ShareFormSkeleton';

// ShareForm is loaded lazily so libsodium-sumo (≈188 KB gz) and fflate are
// not in the route's initial JS bundle. They are pulled in only when the user
// actually clicks "Encrypt & Upload" via the encryption hook.
const LazyShareForm = dynamic(() => import('./ShareForm'), {
	ssr: false,
	loading: () => <ShareFormSkeleton />,
});

export default LazyShareForm;
