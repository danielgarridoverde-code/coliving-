export declare function ListSkeleton({ rows }: {
    rows?: number;
}): any;
export declare function DetailSkeleton(): any;
export declare function ErrorState({ error, onRetry }: {
    error: unknown;
    onRetry?: () => void;
}): any;
export declare function EmptyState({ title, description, action }: {
    title: string;
    description?: string;
    action?: React.ReactNode;
}): any;
