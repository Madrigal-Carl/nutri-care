import { Link, usePage } from '@inertiajs/react';
import {
    BookOpenCheck,
    CalendarClock,
    ChartColumn,
    ClipboardPlus,
    Landmark,
    LayoutGrid,
    MapPin,
    MapPinned,
    SlidersHorizontal,
    Smile,
    UserCog,
    Users,
} from 'lucide-react';
import AppLogo from '@/components/app-logo';
import { NavMain } from '@/components/nav-main';
import { NavUser } from '@/components/nav-user';
import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
} from '@/components/ui/sidebar';
import type { NavItem } from '@/types';

// Plain paths: routes for later phases don't exist yet, so Wayfinder has no helpers for them.
const healthWorkerItems = (overdueCount: number | null): NavItem[] => [
    { title: 'Dashboard', href: '/dashboard', icon: LayoutGrid },
    { title: 'Children', href: '/children', icon: Smile },
    { title: 'Guardians', href: '/guardians', icon: Users },
    {
        title: 'Record measurement',
        href: '/measurements/create',
        icon: ClipboardPlus,
    },
    {
        title: 'Follow-ups',
        href: '/follow-ups',
        icon: CalendarClock,
        badge: overdueCount,
    },
    { title: 'Reports', href: '/reports', icon: ChartColumn },
];

const adminItems: NavItem[] = [
    { title: 'Dashboard', href: '/admin', icon: LayoutGrid },
    { title: 'Health workers', href: '/admin/users', icon: UserCog },
    { title: 'Municipalities', href: '/admin/municipalities', icon: Landmark },
    { title: 'Barangays', href: '/admin/barangays', icon: MapPinned },
    { title: 'Puroks', href: '/admin/puroks', icon: MapPin },
    {
        title: 'Status settings',
        href: '/admin/statuses',
        icon: SlidersHorizontal,
    },
    { title: 'WHO reference', href: '/admin/standards', icon: BookOpenCheck },
    { title: 'Reports', href: '/reports', icon: ChartColumn },
];

export function AppSidebar() {
    const { auth, overdueCount } = usePage().props;
    const isAdmin = auth.user.roles.includes('admin');
    const home = isAdmin ? '/admin' : '/dashboard';

    return (
        <Sidebar collapsible="icon" variant="inset">
            <SidebarHeader>
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton size="lg" asChild>
                            <Link href={home} prefetch>
                                <AppLogo
                                    place={
                                        isAdmin
                                            ? 'Municipal Nutrition Office'
                                            : `Brgy. ${auth.user.barangay?.name ?? ''} Health Center`
                                    }
                                />
                            </Link>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarHeader>

            <SidebarContent>
                {isAdmin ? (
                    <NavMain label="Administration" items={adminItems} />
                ) : (
                    <NavMain
                        label="Health worker"
                        items={healthWorkerItems(overdueCount)}
                    />
                )}
            </SidebarContent>

            <SidebarFooter>
                <NavUser />
            </SidebarFooter>
        </Sidebar>
    );
}
