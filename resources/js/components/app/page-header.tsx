import type { ReactNode } from 'react';

type Props = {
    eyebrow: string;
    title: string;
    description?: string;
    /** Right-aligned buttons; omit for none. */
    actions?: ReactNode;
};

export function PageHeader({ eyebrow, title, description, actions }: Props) {
    return (
        <header className="flex flex-wrap items-end justify-between gap-4">
            <div className="grid gap-1">
                <span className="text-sm font-medium text-muted-foreground">
                    {eyebrow}
                </span>
                <h1 className="text-2xl font-semibold tracking-tight">
                    {title}
                </h1>
                {description && (
                    <p className="text-sm text-muted-foreground">
                        {description}
                    </p>
                )}
            </div>
            {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
        </header>
    );
}
