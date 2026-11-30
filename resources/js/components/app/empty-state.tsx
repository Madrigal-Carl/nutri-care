import type { LucideIcon } from 'lucide-react';

type Props = {
    icon: LucideIcon;
    title: string;
    text: string;
};

export function EmptyState({ icon: Icon, title, text }: Props) {
    return (
        <div className="flex flex-col items-center gap-2 px-6 py-12 text-center">
            <span className="flex size-10 items-center justify-center rounded-lg bg-sidebar-accent text-sidebar-accent-foreground">
                <Icon className="size-5" aria-hidden />
            </span>
            <span className="font-semibold">{title}</span>
            <span className="max-w-sm text-sm text-muted-foreground">
                {text}
            </span>
        </div>
    );
}
