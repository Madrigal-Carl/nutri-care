import { Link, router, usePage } from '@inertiajs/react';
import { LogOut } from 'lucide-react';
import { useState } from 'react';
import { ConfirmDialog } from '@/components/app/confirm-dialog';
import {
    SidebarMenu,
    SidebarMenuAction,
    SidebarMenuButton,
    SidebarMenuItem,
} from '@/components/ui/sidebar';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { useInitials } from '@/hooks/use-initials';
import { useMobileNavigation } from '@/hooks/use-mobile-navigation';
import { logout } from '@/routes';
import { edit } from '@/routes/profile';

/**
 * Sidebar footer: name and role (links to settings) and a log-out button behind the ConfirmDialog.
 */
export function NavUser() {
    const { auth } = usePage().props;
    const getInitials = useInitials();
    const cleanup = useMobileNavigation();
    const [confirmingLogout, setConfirmingLogout] = useState(false);

    const role = auth.user.roles.includes('admin')
        ? 'Administrator'
        : 'Health worker';

    const logOut = () => {
        cleanup();
        router.flushAll();
        router.post(logout());
    };

    return (
        <SidebarMenu>
            <SidebarMenuItem>
                <SidebarMenuButton
                    size="lg"
                    asChild
                    tooltip={{ children: 'Settings' }}
                >
                    <Link
                        href={edit()}
                        prefetch
                        data-test="sidebar-menu-button"
                    >
                        <Avatar className="size-8 rounded-full">
                            <AvatarFallback className="bg-sidebar-accent text-xs font-semibold text-sidebar-accent-foreground">
                                {getInitials(auth.user.name)}
                            </AvatarFallback>
                        </Avatar>
                        <div className="grid flex-1 text-left text-sm leading-tight">
                            <span className="truncate font-semibold">
                                {auth.user.name}
                            </span>
                            <span className="truncate text-xs text-muted-foreground">
                                {role}
                            </span>
                        </div>
                    </Link>
                </SidebarMenuButton>
                <SidebarMenuAction
                    className="top-1/2! size-8 -translate-y-1/2"
                    aria-label="Log out"
                    onClick={() => setConfirmingLogout(true)}
                    data-test="logout-button"
                >
                    <LogOut />
                </SidebarMenuAction>
            </SidebarMenuItem>

            <ConfirmDialog
                open={confirmingLogout}
                onOpenChange={setConfirmingLogout}
                title="Log out of NutriCare?"
                description="Unsaved changes on this page will be lost. You can log back in any time."
                confirmLabel="Log out"
                onConfirm={logOut}
            />
        </SidebarMenu>
    );
}
