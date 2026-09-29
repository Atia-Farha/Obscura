// Sodium initializer
let ready = null;

export async function getSodium() {
	if (!ready) {
		const sodium = (await import('libsodium-wrappers-sumo')).default;
		await sodium.ready;
		ready = sodium;
	}
	return ready;
}
