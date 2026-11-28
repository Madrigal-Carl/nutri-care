import { Search, X } from 'lucide-react';
import type { ReactNode } from 'react';
import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { useQueryFilters } from '@/hooks/use-query-filters';

type Props = {
    /** Omit for short reference lists that only need filters. */
    searchPlaceholder?: string;
    /** Query keys of the FilterDropdowns, cleared by Reset. */
    filterKeys: string[];
    /** The FilterDropdowns, grouped on the right. */
    children?: ReactNode;
};

/** Search on the left (debounced, synced to ?q=), filters + Reset grouped on the right. */
export function DataTableToolbar({
    searchPlaceholder,
    filterKeys,
    children,
}: Props) {
    const { query, visit } = useQueryFilters();
    const [search, setSearch] = useState(query.q ?? '');
    const lastSent = useRef(query.q ?? '');

    useEffect(() => {
        if (search === lastSent.current) {
            return;
        }

        const timer = setTimeout(() => {
            lastSent.current = search;
            visit({ q: search.trim() || undefined });
        }, 300);

        return () => clearTimeout(timer);
    }, [search, visit]);

    const hasFilters = filterKeys.some((key) => query[key]) || Boolean(query.q);

    const reset = () => {
        setSearch('');
        lastSent.current = '';
        visit(
            Object.fromEntries(
                [...filterKeys, 'q'].map((key) => [key, undefined]),
            ),
        );
    };

    return (
        <div className="flex flex-wrap items-center justify-between gap-3">
            {searchPlaceholder === undefined ? (
                <span />
            ) : (
                <label className="flex h-10 w-full items-center gap-2 rounded-lg border border-input bg-background px-3 focus-within:ring-2 focus-within:ring-ring sm:w-72">
                    <Search
                        className="size-4 text-muted-foreground"
                        aria-hidden
                    />
                    <input
                        type="search"
                        aria-label="Search"
                        placeholder={searchPlaceholder}
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                        className="min-w-0 flex-1 bg-transparent text-sm outline-none"
                    />
                </label>
            )}
            <div className="flex flex-wrap items-center gap-2">
                {children}
                {hasFilters && (
                    <Button variant="ghost" className="h-10" onClick={reset}>
                        Reset
                        <X />
                    </Button>
                )}
            </div>
        </div>
    );
}
