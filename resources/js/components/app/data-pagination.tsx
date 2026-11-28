import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useQueryFilters } from '@/hooks/use-query-filters';

export type Paginator<T> = {
    data: T[];
    current_page: number;
    last_page: number;
    from: number | null;
    to: number | null;
    total: number;
};

type Props = {
    paginator: Paginator<unknown>;
    /** Plural noun for the summary: "Showing 11–20 of 248 children". */
    noun: string;
};

export function DataPagination({ paginator, noun }: Props) {
    const { visit } = useQueryFilters();
    const {
        current_page: page,
        last_page: lastPage,
        from,
        to,
        total,
    } = paginator;

    return (
        <nav
            aria-label="Pagination"
            className="flex flex-wrap items-center justify-between gap-3 text-sm"
        >
            <span className="text-muted-foreground">
                {total === 0
                    ? `No ${noun}`
                    : `Showing ${from}–${to} of ${total} ${noun}`}
            </span>
            <div className="flex gap-2">
                <Button
                    variant="outline"
                    disabled={page <= 1}
                    onClick={() => visit({ page: String(page - 1) })}
                >
                    <ChevronLeft />
                    Previous
                </Button>
                <Button
                    variant="outline"
                    disabled={page >= lastPage}
                    onClick={() => visit({ page: String(page + 1) })}
                >
                    Next
                    <ChevronRight />
                </Button>
            </div>
        </nav>
    );
}
