import type { LucideIcon } from 'lucide-react';
export interface NavItem {
    label: string;
    href: string;
    icon: LucideIcon;
}
export interface NavGroup {
    label: string;
    items: NavItem[];
}
export declare const adminNavGroups: NavGroup[];
export declare const residentNavItems: NavItem[];
