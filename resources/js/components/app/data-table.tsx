import type { ReactNode } from 'react';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { formatDate } from '@/lib/format';
import { cn } from '@/lib/utils';

export type Column<T> = {
    key: string;
    header: string;
    cell: (row: T) => ReactNode;
    className?: string;
};

type Props<T> = {
    columns: Column<T>[];
    rows: T[];
    getRowKey: (row: T) => string | number;
    /** The ⋯ RowActions menu for the last column. */
    getRowActions?: (row: T) => ReactNode;
    /** ISO date when archived; the row is greyed with "Archived on …" under its first cell. */
    getArchivedOn?: (row: T) => string | null;
    toolbar?: ReactNode;
    emptyState: ReactNode;
    footer?: ReactNode;
};

export function DataTable<T>({
    columns,
    rows,
    getRowKey,
    getRowActions,
    getArchivedOn,
    toolbar,
    emptyState,
    footer,
}: Props<T>) {
    return (
        <div className="grid gap-4">
            {toolbar}
            <div className="overflow-hidden rounded-xl border bg-card">
                {rows.length === 0 ? (
                    emptyState
                ) : (
                    <Table>
                        <TableHeader className="bg-sidebar">
                            <TableRow>
                                {columns.map((column) => (
                                    <TableHead
                                        key={column.key}
                                        className={column.className}
                                    >
                                        {column.header}
                                    </TableHead>
                                ))}
                                {getRowActions && (
                                    <TableHead className="w-12">
                                        <span className="sr-only">Actions</span>
                                    </TableHead>
                                )}
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {rows.map((row) => {
                                const archivedOn = getArchivedOn?.(row) ?? null;

                                return (
                                    <TableRow
                                        key={getRowKey(row)}
                                        className={cn(
                                            archivedOn &&
                                                'text-muted-foreground',
                                        )}
                                    >
                                        {columns.map((column, index) => (
                                            <TableCell
                                                key={column.key}
                                                className={column.className}
                                            >
                                                {column.cell(row)}
                                                {index === 0 && archivedOn && (
                                                    <span className="block text-xs">
                                                        Archived on{' '}
                                                        {formatDate(archivedOn)}
                                                    </span>
                                                )}
                                            </TableCell>
                                        ))}
                                        {getRowActions && (
                                            <TableCell className="text-right">
                                                {getRowActions(row)}
                                            </TableCell>
                                        )}
                                    </TableRow>
                                );
                            })}
                        </TableBody>
                    </Table>
                )}
            </div>
            {footer}
        </div>
    );
}
