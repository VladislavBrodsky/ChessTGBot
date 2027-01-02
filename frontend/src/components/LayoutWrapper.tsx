'use client';

import { AnimatePresence } from 'framer-motion';
import Navbar from './Navbar';
import dynamic from 'next/dynamic';

const Onboarding = dynamic(() => import('./Onboarding'), { ssr: false });
import { useState, useEffect } from 'react';
import { useDesktopNavigation } from '@/hooks/useDesktopNavigation';
import { useNavbar } from '@/context/NavbarContext';
import { usePathname } from 'next/navigation';
import { useActiveGame } from '@/hooks/useActiveGame';
import { useTelegramBackButton } from '@/hooks/useTelegramBackButton';

interface LayoutWrapperProps {
    children: React.ReactNode;
    className?: string;
    /** Inline style for the content column, e.g. CSS custom properties a page's className reads. */
    contentStyle?: React.CSSProperties;
    bgClass?: string;
    /** Kept for call-site compatibility; header controls live inside PageHeader. */
    hideHeaderControls?: boolean;
}


export default function LayoutWrapper({ children, className = "", contentStyle, bgClass = "bg-brand-void", hideHeaderControls: _hideHeaderControls = false }: LayoutWrapperProps) {
    void _hideHeaderControls;
    const isDesktopBrowser = useDesktopNavigation();
    const pathname = usePathname();
    const { isHidden: isNavbarHiddenByContext } = useNavbar();
    const { activeGameId, urlGameId } = useActiveGame();
    
    useTelegramBackButton(activeGameId, urlGameId);

    const [showOnboarding, setShowOnboarding] = useState<boolean>(false);
    
    useEffect(() => {
        if (typeof window !== 'undefined') {
            const completed = localStorage.getItem("onboarding_completed");
            const isHomePage = (pathname || '').split('?')[0].replace(/\/$/, '').endsWith('/home');
            if (completed !== "true" && !isHomePage) {
                setShowOnboarding(true);
            }
        }
    }, [pathname]);

    const cleanPathname = (pathname || '').split('?')[0].replace(/\/$/, '');
    const isMainNavbarPage = 
        cleanPathname.endsWith('/home') || 
        cleanPathname.endsWith('/settings') || 
        cleanPathname.endsWith('/profile') || 
        cleanPathname.endsWith('/wallet') || 
        cleanPathname.endsWith('/challenges') || 
        cleanPathname.endsWith('/marketplace') || 
        (cleanPathname.endsWith('/game') && !urlGameId) ||
        (cleanPathname.endsWith('/academy') && !cleanPathname.includes('/lesson/') && !cleanPathname.includes('/puzzle'));

    const shouldHideNavbar = showOnboarding || (!isMainNavbarPage && isNavbarHiddenByContext) || (
        !isMainNavbarPage && !!activeGameId
    );

    const isActiveGameOrBoard =
        Boolean(urlGameId) ||
        cleanPathname.includes('/lesson/') ||
        cleanPathname.includes('/puzzle');

    const showAtmosphere = !isActiveGameOrBoard && !showOnboarding;

    return (
        <div className={`app-shell relative min-h-[100dvh] w-full overflow-x-clip ${bgClass} text-brand-primary font-sans`}>
            {showAtmosphere && (
                <div className="app-atmosphere" aria-hidden="true">
                    <div className="app-atmosphere__glow app-atmosphere__glow--a" />
                    <div className="app-atmosphere__glow app-atmosphere__glow--b" />
                    <div className="app-atmosphere__grid" />
                    <div className="app-atmosphere__board" />
                </div>
            )}
            <div
                key={cleanPathname}
                className={`app-content relative z-10 w-full flex flex-col items-center min-h-[100dvh] ${
                    isDesktopBrowser
                        ? 'app-content--desktop'
                        : 'app-content--mobile'
                } ${!isActiveGameOrBoard ? 'reveal-in' : ''} ${className}`}
                style={contentStyle}
            >
                {children}
            </div>

            <Navbar hide={shouldHideNavbar} />

            <AnimatePresence>
                {showOnboarding && (
                    <Onboarding key="onboarding" onClose={() => setShowOnboarding(false)} />
                )}
            </AnimatePresence>
        </div>
    );
}
