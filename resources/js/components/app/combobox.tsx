import { Check, ChevronDown } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
    Command,
    CommandEmpty,
    CommandGroup,
    CommandInput,
    CommandItem,
    CommandList,
} from '@/components/ui/command';
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from '@/components/ui/popover';
import { cn } from '@/lib/utils';

export type ComboboxOption = {
    value: string;
    label: string;
    /** Secondary line, e.g. "0917 555 0142 · House 12, near the chapel". */
    description?: string;
};

type Props = {
    id?: string;
    /** Renders a hidden input so the value posts with an Inertia <Form>. */
    name?: string;
    options: ComboboxOption[];
    value: string;
    onChange: (value: string) => void;
    placeholder: string;
    searchLabel: string;
    emptyText: string;
    invalid?: boolean;
};

/** Searchable select (shadcn Popover + Command) for long lists such as guardians. */
export function Combobox({
    id,
    name,
    options,
    value,
    onChange,
    placeholder,
    searchLabel,
    emptyText,
    invalid,
}: Props) {
    const [open, setOpen] = useState(false);
    const chosen = options.find((option) => option.value === value);

    return (
        <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
                <Button
                    id={id}
                    type="button"
                    variant="outline"
                    role="combobox"
                    aria-expanded={open}
                    aria-invalid={invalid || undefined}
                    className="h-10 w-full justify-between font-normal"
                >
                    <span
                        className={cn(
                            'truncate',
                            !chosen && 'text-muted-foreground',
                        )}
                    >
                        {chosen?.label ?? placeholder}
                    </span>
                    <ChevronDown
                        className="text-muted-foreground"
                        aria-hidden
                    />
                </Button>
            </PopoverTrigger>
            {name && <input type="hidden" name={name} value={value} />}
            <PopoverContent
                align="start"
                className="w-(--radix-popover-trigger-width) p-0"
            >
                <Command
                    filter={(itemValue, search) => {
                        const option = options.find(
                            (o) => o.value === itemValue,
                        );
                        const haystack =
                            `${option?.label} ${option?.description ?? ''}`.toLowerCase();

                        return haystack.includes(search.toLowerCase()) ? 1 : 0;
                    }}
                >
                    <CommandInput
                        placeholder="Search…"
                        aria-label={searchLabel}
                    />
                    <CommandList>
                        <CommandEmpty>{emptyText}</CommandEmpty>
                        <CommandGroup>
                            {options.map((option) => (
                                <CommandItem
                                    key={option.value}
                                    value={option.value}
                                    onSelect={() => {
                                        onChange(option.value);
                                        setOpen(false);
                                    }}
                                >
                                    <span className="grid flex-1">
                                        <span>{option.label}</span>
                                        {option.description && (
                                            <span className="text-xs text-muted-foreground">
                                                {option.description}
                                            </span>
                                        )}
                                    </span>
                                    <Check
                                        className={cn(
                                            option.value === value
                                                ? 'opacity-100'
                                                : 'opacity-0',
                                        )}
                                        aria-hidden
                                    />
                                </CommandItem>
                            ))}
                        </CommandGroup>
                    </CommandList>
                </Command>
            </PopoverContent>
        </Popover>
    );
}
