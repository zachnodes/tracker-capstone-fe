import { createFileRoute, redirect } from '@tanstack/react-router';
import { AdminPage } from '../../components/AdminPage';
import { endpoints } from '../../api/endpoints';

// Not logged in -> login page. Logged in but not an admin -> dashboard.
// This only hides the page; the API's [Authorize(Roles = "Admin")] is what protects the data.
export const Route = createFileRoute('/admin/')({
    beforeLoad: async ({ context }) => {
        const user = await context.queryClient.ensureQueryData({
            queryKey: ['currentUser'],
            queryFn: async () => {
                const response = await fetch(endpoints.me, {
                    method: 'GET',
                    headers: { 'Content-Type': 'application/json' },
                    credentials: 'include',
                });

                if (!response.ok) {
                    return null;
                }

                return response.json();
            }
        });
        if (!user) {
            throw redirect({ to: '/login' });
        }
        if (user.role !== 'Admin') {
            throw redirect({ to: '/dashboard' });
        }
    },
    component: AdminPage,
})
