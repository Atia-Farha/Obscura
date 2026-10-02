export const PASSWORD_RULES = {
	minLength: 8,
	hasUpper: /[A-Z]/,
	hasLower: /[a-z]/,
	hasNumber: /\d/,
	hasSpecial: /[^A-Za-z0-9]/,
};

export const STRENGTH_LABELS = ['', 'Weak', 'Fair', 'Strong', 'Strong'];

export function evaluatePassword(password) {
	const value = password ?? '';
	const hasMinLength = value.length >= PASSWORD_RULES.minLength;
	const hasNumber = PASSWORD_RULES.hasNumber.test(value);
	const hasUpper = PASSWORD_RULES.hasUpper.test(value);
	const hasLower = PASSWORD_RULES.hasLower.test(value);
	const hasUpperLower = hasUpper && hasLower;
	const hasSpecial = PASSWORD_RULES.hasSpecial.test(value);

	const checks = [hasMinLength, hasNumber, hasUpperLower, hasSpecial];
	const strength = checks.filter(Boolean).length;
	const strengthBars = Math.min(strength, 4);
	const strengthLabel = STRENGTH_LABELS[strength] ?? '';

	const isStrong = hasMinLength && hasNumber && hasUpperLower && hasSpecial;

	return {
		password: value,
		hasMinLength,
		hasNumber,
		hasUpperLower,
		hasSpecial,
		strength,
		strengthBars,
		strengthLabel,
		isStrong,
	};
}

export function getPasswordValidators() {
	return {
		hasNumber: (value) => PASSWORD_RULES.hasNumber.test(value) || 'Must include at least one number.',
		hasUpperLower: (value) => (PASSWORD_RULES.hasUpper.test(value) && PASSWORD_RULES.hasLower.test(value)) || 'Must include upper and lower case letters.',
		hasSpecial: (value) => PASSWORD_RULES.hasSpecial.test(value) || 'Must include at least one special character.',
	};
}
