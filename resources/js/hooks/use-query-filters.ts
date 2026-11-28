import { router, usePage } from '@inertiajs/react';

type Changes = Record<string, string | undefined>;

/**
 * List filters live in the URL query (?q=&status=SW,W&records=archived&page=2), so they
 * survive reloads and can be shared. Any change other than `page` goes back to page 1.
 */
export function useQueryFilters() {
    const { url } = usePage();
    const current = new URL(url, 'http://localhost');
    const query = Object.fromEntries(current.searchParams);

    const visit = (changes: Changes) => {
        const next: Changes = { ...query, ...changes, page: changes.page };

        router.get(
            current.pathname,
            Object.fromEntries(
                Object.entries(next).filter(([, value]) => value),
            ),
            { preserveState: true, preserveScroll: true, replace: true },
        );
    };

    return { query, visit };
}
