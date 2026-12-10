import { useQuery } from '@tanstack/react-query';
import { endpoints } from '../api/endpoints';

export interface CurrentUser {
  userId: string;
  email: string;
  role: "User" | "Admin";
  connectCode: string | null;
  startggPlayerId: string | null; // null = start.gg account not linked
}

export function useCurrentUser() {
    return useQuery({
        queryKey: ['currentUser'],
        queryFn: async (): Promise<CurrentUser | null> => {
            const response = await fetch(endpoints.me, {
                method: 'GET',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'include', // Include cookies in the request
            });

            if (!response.ok) {
                return null; // Return null if the request fails (e.g., user is not authenticated)
            }

            return response.json();

        },
        retry: false, // Do not retry on failure
    });
}