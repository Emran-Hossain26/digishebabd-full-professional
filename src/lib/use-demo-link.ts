// "Live demo" links. Internal demos are sign-in only, so signed-out visitors go to sign in first
// and come straight back to the demo afterwards.

import { useCallback } from "react";
import { useAuth } from "@/context/auth";
import type { Software } from "@/data/types";
import { demoHref, demoPath } from "@/lib/software";

export function useDemoHref() {
  const { user } = useAuth();
  return useCallback(
    (s: Pick<Software, "slug" | "demoUrl">) => {
      const href = demoHref(s);
      if (user || /^https?:\/\//.test(href)) return href;
      return `/auth?redirect=${encodeURIComponent(demoPath(s.slug))}`;
    },
    [user],
  );
}
