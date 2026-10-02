'use client';

import dynamic from 'next/dynamic';
import GlobeFallback from './GlobeFallback';

const LazyCobeGlobe = dynamic(() => import('./CobeGlobe'), {
	ssr: false,
	loading: () => <GlobeFallback />,
});

export default LazyCobeGlobe;
