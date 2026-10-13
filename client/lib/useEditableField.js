'use client';

import { useCallback, useState } from 'react';
import { useForm } from 'react-hook-form';

export function useEditableField({ defaultValues, resetKey, onSubmit }) {
	const [isEditing, setIsEditing] = useState(false);
	const [trackedKey, setTrackedKey] = useState(resetKey);

	if (resetKey !== trackedKey) {
		setTrackedKey(resetKey);
		setIsEditing(false);
	}

	const {
		register,
		handleSubmit,
		reset,
		formState: { errors, isSubmitting },
	} = useForm({
		defaultValues,
		mode: 'onChange',
	});

	const start = useCallback(() => setIsEditing(true), []);

	const cancel = useCallback(() => {
		reset(defaultValues);
		setIsEditing(false);
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [reset]);

	const submit = handleSubmit(async (data) => {
		const result = await onSubmit(data);
		if (result !== false) {
			setIsEditing(false);
		}
		return result;
	});

	return {
		register,
		errors,
		isSubmitting,
		isEditing,
		start,
		cancel,
		submit,
	};
}
