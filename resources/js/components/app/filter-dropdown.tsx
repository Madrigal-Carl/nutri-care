import { Check, ChevronDown, ListFilter } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
    Command,
    CommandEmpty,
    CommandGroup,
    CommandInput,
    CommandItem,
    CommandList,
    CommandSeparator,
} from '@/components/ui/command';
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from '@/components/ui/popover';
import { useQueryFilters } from '@/hooks/use-query-filters';
import { cn } from '@/lib/utils';

export type FilterOption = {
    value: string;
    label: string;
    count?: number;
    /** Colour dot, e.g. a status fill. */
    dot?: string;
};

type Props = {
    label: string;
    /** URL query key, e.g. "status". Multi-select values are comma-joined. */
    param: string;
    options: FilterOption[];
    multiple?: boolean;
    /** Single-select value used when the param is absent (Records: "active"). */
    defaultValue?: string;
    /** Heading inside the panel, e.g. "Filter by status". */
    heading?: string;
    /** Adds a search box, for long lists such as barangays. */
    searchable?: boolean;
};

/** A filter is a dropdown, never chips. Dashed border = no selection. */
export function FilterDropdown({
    label,
    param,
    options,
    multiple = false,
    defaultValue,
    heading,
    searchable = false,
}: Props) {
    const { query, visit } = useQueryFilters();
    const raw = query[param];
    const selected = raw ? raw.split(',') : defaultValue ? [defaultValue] : [];
    const isFiltered = Boolean(raw) && raw !== defaultValue;

    const choose = (value: string) => {
        const next = multiple
            ? selected.includes(value)
                ? selected.filter((v) => v !== value)
                : [...selected, value]
            : [value];
        const joined = next.join(',');
        visit({
            [param]: joined === defaultValue ? undefined : joined || undefined,
        });
    };

    const badge =
        selected.length === 1
            ? options.find((o) => o.value === selected[0])?.label
            : selected.length > 1
              ? `${selected.length} selected`
              : null;

    return (
        <Popover>
            <PopoverTrigger asChild>
                <Button
                    variant="outline"
                    className={cn(
                        'h-10 gap-2 pr-2.5 pl-3 font-medium',
                        selected.length === 0 && 'border-dashed',
                    )}
                    data-filtered={isFiltered || undefined}
                >
                    <ListFilter className="text-muted-foreground" aria-hidden />
                    {label}
                    {badge && (
                        <span className="rounded-md bg-muted px-2 py-0.5 text-xs font-semibold">
                            {badge}
                        </span>
                    )}
                    <ChevronDown
                        className="text-muted-foreground"
                        aria-hidden
                    />
                </Button>
            </PopoverTrigger>
            <PopoverContent align="end" className="w-60 p-0">
                <Command
                    filter={(itemValue, search) =>
                        (
                            options.find((o) => o.value === itemValue)?.label ??
                            ''
                        )
                            .toLowerCase()
                            .includes(search.toLowerCase())
                            ? 1
                            : 0
                    }
                >
                    {searchable && (
                        <CommandInput
                            placeholder="Search…"
                            aria-label={`Search ${label.toLowerCase()}`}
                        />
                    )}
                    <CommandList>
                        {searchable && <CommandEmpty>No match.</CommandEmpty>}
                        <CommandGroup heading={heading ?? label}>
                            {options.map((option) => {
                                const isOn = selected.includes(option.value);

                                return (
                                    <CommandItem
                                        key={option.value}
                                        value={option.value}
                                        onSelect={() => choose(option.value)}
                                        aria-selected={isOn}
                                        className="min-h-9 gap-2.5"
                                    >
                                        <span
                                            className={cn(
                                                'flex size-4 shrink-0 items-center justify-center border',
                                                multiple
                                                    ? 'rounded'
                                                    : 'rounded-full',
                                                isOn
                                                    ? 'border-primary bg-primary text-primary-foreground'
                                                    : 'border-input',
                                            )}
                                            aria-hidden
                                        >
                                            {isOn && (
                                                <Check className="size-3" />
                                            )}
                                        </span>
                                        {option.dot && (
                                            <span
                                                className="size-2 rounded-full"
                                                style={{
                                                    background: option.dot,
                                                }}
                                                aria-hidden
                                            />
                                        )}
                                        <span className="flex-1">
                                            {option.label}
                                        </span>
                                        {option.count !== undefined && (
                                            <span className="text-xs text-muted-foreground">
                                                {option.count}
                                            </span>
                                        )}
                                    </CommandItem>
                                );
                            })}
                        </CommandGroup>
                        {multiple && selected.length > 0 && (
                            <>
                                <CommandSeparator />
                                <CommandGroup>
                                    <CommandItem
                                        onSelect={() =>
                                            visit({ [param]: undefined })
                                        }
                                        className="justify-center"
                                    >
                                        Clear filter
                                    </CommandItem>
                                </CommandGroup>
                            </>
                        )}
                    </CommandList>
                </Command>
            </PopoverContent>
        </Popover>
    );
}
