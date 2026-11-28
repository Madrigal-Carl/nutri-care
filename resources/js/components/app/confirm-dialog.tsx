import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from '@/components/ui/alert-dialog';

type Props = {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    title: string;
    description: string;
    confirmLabel?: string;
    onConfirm?: () => void;
    /** danger (red) for archive and deactivate; primary (teal) for restore, reactivate, log out. */
    tone?: 'danger' | 'primary';
    /** A rule prevents the action: show only OK. */
    blocked?: boolean;
};

/**
 * The one confirmation used before every archive, restore, deactivate, reactivate and log-out.
 */
export function ConfirmDialog({
    open,
    onOpenChange,
    title,
    description,
    confirmLabel = 'Confirm',
    onConfirm,
    tone = 'primary',
    blocked = false,
}: Props) {
    return (
        <AlertDialog open={open} onOpenChange={onOpenChange}>
            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>{title}</AlertDialogTitle>
                    <AlertDialogDescription>
                        {description}
                    </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                    {blocked ? (
                        <AlertDialogAction>OK</AlertDialogAction>
                    ) : (
                        <>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction
                                variant={
                                    tone === 'danger'
                                        ? 'destructive'
                                        : 'default'
                                }
                                onClick={onConfirm}
                                data-test="confirm-dialog-confirm"
                            >
                                {confirmLabel}
                            </AlertDialogAction>
                        </>
                    )}
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    );
}
