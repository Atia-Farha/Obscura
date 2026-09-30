import sodium from 'libsodium-wrappers-sumo';

let readyPromise = null;

export function getSodium() {
	if (!readyPromise) {
		readyPromise = sodium.ready.then(() => sodium);
	}
	return readyPromise;
}
