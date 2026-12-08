"use client";

import {
  createContext,
  useContext,
  useLayoutEffect,
  useState,
  type ReactNode,
} from "react";

type CockpitPageTitleContextValue = {
  pageTitle: string | null;
  pageSubtitle: string | null;
  setPageTitle: (title: string | null) => void;
  setPageSubtitle: (subtitle: string | null) => void;
};

const CockpitPageTitleContext =
  createContext<CockpitPageTitleContextValue | null>(null);

export function CockpitPageTitleProvider({ children }: { children: ReactNode }) {
  const [pageTitle, setPageTitle] = useState<string | null>(null);
  const [pageSubtitle, setPageSubtitle] = useState<string | null>(null);

  return (
    <CockpitPageTitleContext.Provider
      value={{ pageTitle, pageSubtitle, setPageTitle, setPageSubtitle }}
    >
      {children}
    </CockpitPageTitleContext.Provider>
  );
}

export function useCockpitPageTitleState(): CockpitPageTitleContextValue {
  const ctx = useContext(CockpitPageTitleContext);
  if (!ctx) {
    throw new Error(
      "useCockpitPageTitleState deve ser usado dentro de CockpitPageTitleProvider",
    );
  }
  return ctx;
}

/** Publica o título (e subtítulo opcional) na topbar; limpa ao desmontar. */
export function useCockpitPageTitle(
  title: string,
  subtitle?: string | null,
): void {
  const { setPageTitle, setPageSubtitle } = useCockpitPageTitleState();
  useLayoutEffect(() => {
    setPageTitle(title);
    setPageSubtitle(subtitle ?? null);
    return () => {
      setPageTitle(null);
      setPageSubtitle(null);
    };
  }, [setPageTitle, setPageSubtitle, title, subtitle]);
}
