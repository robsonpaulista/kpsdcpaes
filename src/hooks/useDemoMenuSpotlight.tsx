"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";

export type DemoMenuSpotlightState = {
  /** Demo aberta — menu expandido e elevado sobre o overlay. */
  active: boolean;
  /** Href do item a destacar; null = só abre o menu. */
  href: string | null;
};

type DemoMenuSpotlightContextValue = DemoMenuSpotlightState & {
  setSpotlight: (next: DemoMenuSpotlightState | null) => void;
};

const DemoMenuSpotlightContext =
  createContext<DemoMenuSpotlightContextValue | null>(null);

const IDLE: DemoMenuSpotlightState = { active: false, href: null };

export function DemoMenuSpotlightProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [state, setState] = useState<DemoMenuSpotlightState>(IDLE);

  const setSpotlight = useCallback((next: DemoMenuSpotlightState | null) => {
    setState(next ?? IDLE);
  }, []);

  const value = useMemo(
    () => ({ ...state, setSpotlight }),
    [state, setSpotlight],
  );

  return (
    <DemoMenuSpotlightContext.Provider value={value}>
      {children}
    </DemoMenuSpotlightContext.Provider>
  );
}

export function useDemoMenuSpotlight(): DemoMenuSpotlightContextValue {
  const ctx = useContext(DemoMenuSpotlightContext);
  if (!ctx) {
    throw new Error(
      "useDemoMenuSpotlight deve ser usado dentro de DemoMenuSpotlightProvider",
    );
  }
  return ctx;
}
