import type { ReactNode } from 'react';

type Props = {
    title: string;
    subtitle: string;
    children: ReactNode;
    /** Shown top-right, e.g. "+12 since June". */
    aside?: ReactNode;
    className?: string;
};

/** A titled card section on the dashboard and reports pages. */
export function SectionCard({
    title,
    subtitle,
    children,
    aside,
    className,
}: Props) {
    return (
        <section
            className={`grid content-start gap-4 rounded-xl border bg-card p-5 ${className ?? ''}`}
        >
            <div className="flex items-start justify-between gap-3">
                <div className="grid gap-0.5">
                    <h2 className="font-semibold">{title}</h2>
                    <span className="text-sm text-muted-foreground">
                        {subtitle}
                    </span>
                </div>
                {aside}
            </div>
            {children}
        </section>
    );
}
