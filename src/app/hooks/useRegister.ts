import { useMutation } from '@tanstack/react-query';
import { endpoints } from '../api/endpoints';

interface RegisterCredentials {
  email: string;
  password: string;
}

// Creates the account. It doesn't log you in: the login page calls login right after.
export function useRegister() {
    return useMutation({
        mutationFn: async ({ email, password }: RegisterCredentials) => {
            const response = await fetch(endpoints.register, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password }),
            });

            if (!response.ok) {
                const errorBody = await response.json().catch(() => null);
                // 409 = email taken; 400 = validation (e.g. password under 8 characters)
                const validationMessage = errorBody?.errors
                    ? Object.values(errorBody.errors as Record<string, string[]>).flat()[0]
                    : null;
                throw new Error(errorBody?.message ?? validationMessage ?? 'Registration failed');
            }
        },
    });
}
