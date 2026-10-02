// Lazy loader for libsodium-wrappers-sumo.
//
// We intentionally do NOT `import sodium from 'libsodium-wrappers-sumo'` at
// the top of this module. A top-level static import would force the bundler
// to walk the libsodium graph whenever ANY route transitively touches this
// file — even routes that never actually call `getSodium()` (e.g. the SSR
// pass for /dashboard/share). That walk is what bloated the server-side
// ShareForm chunk to ~560 KB.
//
// Instead we use a dynamic `import()` inside `getSodium()`. The bundler sees
// no static edge to libsodium, so libsodium ends up in its own async chunk
// loaded only on the first call — and only from contexts that actually need
// it (Web Worker + the encryption hook on user click).
let sodiumPromise = null;

export function getSodium() {
	if (!sodiumPromise) {
		sodiumPromise = import('libsodium-wrappers-sumo').then((mod) => {
			const sodium = mod.default ?? mod;
			return sodium.ready.then(() => sodium);
		});
	}
	return sodiumPromise;
}
