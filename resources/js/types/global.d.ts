import type { Auth } from '@/types/auth';

declare module 'react' {
    interface InputHTMLAttributes<T> {
        passwordrules?: string;
    }
}

declare module '@inertiajs/core' {
    export interface InertiaConfig {
        sharedPageProps: {
            name: string;
            auth: Auth;
            sidebarOpen: boolean;
            /** Overdue follow-ups for the health worker sidebar badge; null for admins. */
            overdueCount: number | null;
            [key: string]: unknown;
        };
    }
}
