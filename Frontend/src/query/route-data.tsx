import { createContext, useContext, type ReactNode } from "react";

const SsrDataContext = createContext<unknown>(undefined);

/**
 * Server-rendered data flows through this provider so pages never call data
 * router hooks. Unit tests render pages directly (no provider) and TanStack
 * Query keeps its normal client fetch path.
 */
export function SsrDataProvider({
  initialData,
  children,
}: {
  initialData: unknown;
  children: ReactNode;
}) {
  return (
    <SsrDataContext.Provider value={initialData}>
      {children}
    </SsrDataContext.Provider>
  );
}

export function useSsrRouteData<T>(routeId?: string): T | undefined {
  // Kept for call-site readability and future route-scoped caching.
  void routeId;
  return useContext(SsrDataContext) as T | undefined;
}
