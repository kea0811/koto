import { AppRouterInstance } from 'next/dist/shared/lib/app-router-context.shared-runtime';

// Navigation cache to prevent redundant navigations
const navigationCache = new Map<string, number>();
const NAVIGATION_DEBOUNCE = 300; // ms

export class NavigationOptimizer {
  private static router: AppRouterInstance | null = null;
  private static preloadedRoutes = new Set<string>();
  private static navigationInProgress = false;

  static setRouter(router: AppRouterInstance) {
    this.router = router;
  }

  static async navigate(href: string, options?: { 
    scroll?: boolean;
    shallow?: boolean;
  }) {
    if (!this.router) {
      console.warn('Router not initialized');
      window.location.href = href;
      return;
    }

    // Prevent duplicate navigations
    const now = Date.now();
    const lastNavigation = navigationCache.get(href);
    if (lastNavigation && now - lastNavigation < NAVIGATION_DEBOUNCE) {
      return;
    }

    // Prevent concurrent navigations
    if (this.navigationInProgress) {
      return;
    }

    navigationCache.set(href, now);
    this.navigationInProgress = true;

    try {
      // Use router.push for client-side navigation (faster)
      await this.router.push(href, options);
    } catch (error) {
      console.error('Navigation error:', error);
      // Fallback to window.location if router fails
      window.location.href = href;
    } finally {
      this.navigationInProgress = false;
    }
  }

  static preload(href: string) {
    if (!this.router || this.preloadedRoutes.has(href)) {
      return;
    }

    this.preloadedRoutes.add(href);
    
    // Prefetch the route
    if ('prefetch' in this.router) {
      this.router.prefetch(href);
    }
  }

  static isNavigating() {
    return this.navigationInProgress;
  }
}

// Utility function to handle navigation with optimistic UI
export function optimisticNavigate(
  href: string, 
  router: AppRouterInstance,
  callbacks?: {
    onStart?: () => void;
    onComplete?: () => void;
  }
) {
  callbacks?.onStart?.();
  
  // Use router.push for faster navigation
  router.push(href).then(() => {
    callbacks?.onComplete?.();
  }).catch((error) => {
    console.error('Navigation failed:', error);
    callbacks?.onComplete?.();
  });
}