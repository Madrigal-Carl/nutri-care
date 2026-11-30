export type Role = 'admin' | 'health_worker';

export type User = {
    id: number;
    name: string;
    email: string;
    avatar?: string;
    email_verified_at: string | null;
    roles: Role[];
    permissions: string[];
    /** Null for admins. */
    barangay: { id: number; name: string } | null;
};

export type Auth = {
    user: User;
};
