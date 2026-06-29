import type { Insight } from '@/types/finance';
export declare function InsightCard({ insight, onAcknowledge, onAct, onDismiss, isMutating, }: {
    insight: Insight;
    onAcknowledge?: () => void;
    onAct?: () => void;
    onDismiss?: () => void;
    isMutating?: boolean;
}): any;
