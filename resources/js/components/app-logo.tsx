import { Leaf } from 'lucide-react';

export default function AppLogo({ place }: { place?: string }) {
    return (
        <>
            <div className="flex aspect-square size-8 items-center justify-center rounded-md bg-sidebar-primary text-sidebar-primary-foreground">
                <Leaf className="size-[18px]" aria-hidden />
            </div>
            <div className="ml-1 grid flex-1 text-left text-sm">
                <span className="truncate leading-tight font-semibold">
                    NutriCare
                </span>
                {place && (
                    <span className="truncate text-xs text-muted-foreground">
                        {place}
                    </span>
                )}
            </div>
        </>
    );
}
