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
