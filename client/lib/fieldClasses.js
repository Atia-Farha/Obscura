// Shared Tailwind classnames for form fields. Imported wherever a styled
// input/label/button matches the auth/setting surface.
export const inputClass = 'h-10 w-full rounded-lg border border-quaternary bg-[#1d1b2c]/80 px-3.5 text-[13px] text-primary outline-none transition-all placeholder:text-secondary/50 hover:border-quaternary/80 focus:border-tertiary/60 focus:bg-[#1d1b2c] focus:shadow-[0_0_0_3px_rgba(242,174,112,0.15)]';

export const inputErrorClass = 'h-10 w-full rounded-lg border border-red-500/60 bg-[#1d1b2c]/80 px-3.5 text-[13px] text-primary outline-none transition-all placeholder:text-secondary/50 focus:border-red-500/80 focus:bg-[#1d1b2c] focus:shadow-[0_0_0_3px_rgba(239,68,68,0.15)]';

export const labelClass = 'mb-2 block text-[11px] font-semibold uppercase tracking-[0.12em] text-secondary';

export function fieldClass(hasError) {
	return hasError ? inputErrorClass : inputClass;
}
