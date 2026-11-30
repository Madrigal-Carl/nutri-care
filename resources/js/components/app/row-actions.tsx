import { Ellipsis } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

type Props = {
    /** Used in the button's accessible name: "Actions for {name}". */
    name: string;
    archived?: boolean;
    /** Omit where the row is already on its own page (measurement history). */
    onView?: () => void;
    onEdit?: () => void;
    /** One extra item for active rows, after Edit (e.g. Resend invite). */
    extra?: { label: string; onSelect: () => void };
    /** Omit for rows that can't be archived (Status settings). */
    onArchive?: () => void;
    onRestore?: () => void;
    archiveLabel?: string;
    restoreLabel?: string;
};

/**
 * Active rows: View · Edit · Archive (red). Archived rows: View · Restore.
 * Health workers pass Deactivate / Reactivate as labels.
 */
export function RowActions({
    name,
    archived = false,
    onView,
    onEdit,
    extra,
    onArchive,
    onRestore,
    archiveLabel = 'Archive',
    restoreLabel = 'Restore',
}: Props) {
    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button
                    variant="ghost"
                    size="icon"
                    className="size-9"
                    aria-label={`Actions for ${name}`}
                >
                    <Ellipsis />
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="min-w-36">
                {onView && (
                    <DropdownMenuItem onSelect={onView}>View</DropdownMenuItem>
                )}
                {archived ? (
                    onRestore && (
                        <DropdownMenuItem onSelect={onRestore}>
                            {restoreLabel}
                        </DropdownMenuItem>
                    )
                ) : (
                    <>
                        {onEdit && (
                            <DropdownMenuItem onSelect={onEdit}>
                                Edit
                            </DropdownMenuItem>
                        )}
                        {extra && (
                            <DropdownMenuItem onSelect={extra.onSelect}>
                                {extra.label}
                            </DropdownMenuItem>
                        )}
                        {onArchive && (
                            <>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem
                                    variant="destructive"
                                    onSelect={onArchive}
                                >
                                    {archiveLabel}
                                </DropdownMenuItem>
                            </>
                        )}
                    </>
                )}
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
