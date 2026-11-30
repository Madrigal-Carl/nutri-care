import { useRef } from 'react';

type FocusHandler = (event: Event) => void;

/**
 * Our dialogs open from plain buttons and menu items rather than a Radix Trigger, so Radix
 * has nothing to send focus back to when they close (focus fell to the top of the page).
 * Remember what had focus when the dialog opened and return it there (WCAG 2.4.3).
 */
export function useReturnFocus(handlers: {
    onOpenAutoFocus?: FocusHandler;
    onCloseAutoFocus?: FocusHandler;
}): { onOpenAutoFocus: FocusHandler; onCloseAutoFocus: FocusHandler } {
    const opener = useRef<HTMLElement | null>(null);

    return {
        onOpenAutoFocus: (event) => {
            opener.current =
                document.activeElement instanceof HTMLElement
                    ? document.activeElement
                    : null;
            handlers.onOpenAutoFocus?.(event);
        },
        onCloseAutoFocus: (event) => {
            handlers.onCloseAutoFocus?.(event);
            const element = opener.current;

            if (
                !event.defaultPrevented &&
                element?.isConnected &&
                element !== document.body
            ) {
                event.preventDefault();
                element.focus();
            }
        },
    };
}
