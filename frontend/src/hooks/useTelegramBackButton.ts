import { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useLocale } from 'next-intl';

export function useTelegramBackButton(activeGameId: string | null, urlGameId: string | null) {
    const locale = useLocale();
    const pathname = usePathname();
    const router = useRouter();

    useEffect(() => {
        if (typeof window === 'undefined' || !window.Telegram?.WebApp) return;
        const tg = window.Telegram.WebApp;
        // The SDK also exists in ordinary browsers, where show() has no native
        // host UI. Keep the visible HTML back link in that environment.
        if (!tg.initData) {
            document.documentElement.classList.remove('tg-back-button-active');
            return;
        }
        if (!tg.BackButton) return;

        const cleanPath = (pathname || '').split('?')[0].replace(/\/$/, '');
        const hasActiveGame = !!activeGameId || !!urlGameId;
        const isMainTab = 
            cleanPath.endsWith('/home') || 
            cleanPath.endsWith('/settings') || 
            cleanPath.endsWith('/profile') || 
            cleanPath.endsWith('/wallet') || 
            cleanPath.endsWith('/challenges') || 
            cleanPath.endsWith('/marketplace') ||
            (cleanPath.endsWith('/academy') && !cleanPath.includes('/lesson/') && !cleanPath.includes('/puzzle'));
        
        const shouldShow = !isMainTab && !hasActiveGame;

        const handleBackClick = () => {
            if (pathname.includes('/admin')) {
                window.location.href = `/${locale}/settings`;
            } else if (pathname.includes('/game')) {
                router.push(`/${locale}/home`);
            } else {
                router.back();
            }
        };

        // Android WebView can throw "Error invoking postEvent: Java object is gone"
        // if the native bridge is detached during navigation or backgrounding.
        try {
            if (shouldShow) {
                tg.BackButton.show();
                document.documentElement.classList.add('tg-back-button-active');
                tg.onEvent?.('backButtonClicked', handleBackClick);
            } else {
                tg.BackButton.hide();
                document.documentElement.classList.remove('tg-back-button-active');
            }
        } catch (err) {
            document.documentElement.classList.remove('tg-back-button-active');
            console.warn("Failed to update Telegram back button", err);
        }

        return () => {
            try {
                tg.offEvent?.('backButtonClicked', handleBackClick);
                document.documentElement.classList.remove('tg-back-button-active');
            } catch (err) {
                console.warn("Failed to cleanup back button", err);
            }
        };
    }, [pathname, locale, router, activeGameId, urlGameId]);
}
