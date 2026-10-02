'use client';

import dynamic from 'next/dynamic';
import GlobeFallback from './GlobeFallback';

// CobeGlobe imports `cobe` (a WebGL globe library) and starts a requestAnimationFrame
// loop on mount. Loading it lazily keeps cobe out of the initial route bundle, so
// login/signup don't ship WebGL code to every visitor.
//
// `ssr: false` is intentional: cobe needs `window` and a real WebGL context.
const LazyCobeGlobe = dynamic(() => import('./CobeGlobe'), {
	ssr: false,
	loading: () => <GlobeFallback />,
});

export default LazyCobeGlobe;
