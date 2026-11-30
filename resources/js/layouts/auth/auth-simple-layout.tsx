import { Link } from '@inertiajs/react';
import { ChevronLeft, Leaf } from 'lucide-react';
import { home } from '@/routes';
import type { AuthLayoutProps } from '@/types';

/** Login and account pages (design/Login.dc.html): back link, logo tile, heading, form card. */
export default function AuthSimpleLayout({
    children,
    title,
    description,
    footer,
}: AuthLayoutProps) {
    return (
        <div className="flex min-h-svh items-center justify-center bg-muted/40 px-4 py-12">
            <div className="flex w-full max-w-[400px] flex-col items-center gap-6">
                <Link
                    href={home()}
                    className="inline-flex items-center gap-1 self-start text-sm font-medium text-primary hover:underline"
                >
                    <ChevronLeft className="size-3.5" aria-hidden />
                    Back to home
                </Link>
                <div className="flex flex-col items-center gap-2.5 text-center">
                    <div className="flex size-11 items-center justify-center rounded-[10px] bg-primary text-primary-foreground">
                        <Leaf className="size-6" aria-hidden />
                    </div>
                    <h1 className="text-[22px] font-semibold">{title}</h1>
                    {description && (
                        <p className="text-sm text-muted-foreground">
                            {description}
                        </p>
                    )}
                </div>
                <div className="w-full rounded-xl border bg-card p-6">
                    {children}
                </div>
                {footer && (
                    <p className="text-center text-sm text-muted-foreground">
                        {footer}
                    </p>
                )}
            </div>
        </div>
    );
}
