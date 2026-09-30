// Reusable password input with a built-in show/hide toggle. Spread
// `...register(...)` as `registration` to wire react-hook-form.
'use client';

import { forwardRef, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { inputClass, inputErrorClass } from '../../lib/fieldClasses';

const PasswordInput = forwardRef(function PasswordInput({ hasError, className = '', iconSize = 16, registration, ...rest }, ref) {
	const [visible, setVisible] = useState(false);

	return (
		<div className="relative">
			<input ref={ref} type={visible ? 'text' : 'password'} className={`${hasError ? inputErrorClass : inputClass} pr-10 ${className}`} {...registration} {...rest} />
			<button type="button" onClick={() => setVisible((v) => !v)} aria-label={visible ? 'Hide password' : 'Show password'} className="absolute right-3 top-1/2 -translate-y-1/2 text-secondary transition hover:text-primary">
				{visible ? <EyeOff size={iconSize} /> : <Eye size={iconSize} />}
			</button>
		</div>
	);
});

export default PasswordInput;
