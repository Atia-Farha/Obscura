'use client';

import dynamic from 'next/dynamic';
import ShareFormSkeleton from './ShareFormSkeleton';

const LazyShareForm = dynamic(() => import('./ShareForm'), {
	ssr: false,
	loading: () => <ShareFormSkeleton />,
});

export default LazyShareForm;
