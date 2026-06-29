interface MobileNavProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
}
/** Slide-in drawer used by the admin shell on mobile (replaces the persistent sidebar). */
export declare function MobileNav({ open, onOpenChange }: MobileNavProps): any;
export {};
