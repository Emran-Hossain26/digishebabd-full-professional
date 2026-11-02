// 404 page.

import { Link } from "react-router-dom";
import { Compass, Home, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { usePageMeta } from "@/lib/seo";

export function NotFoundPage() {
  usePageMeta("Page not found");
  return (
    <div className="mx-auto flex max-w-2xl flex-col items-center px-4 py-24 text-center">
      <span className="grid h-20 w-20 place-items-center rounded-3xl bg-accent text-primary">
        <Compass className="h-10 w-10" />
      </span>
      <h1 className="mt-6 text-6xl font-extrabold tracking-tight">404</h1>
      <p className="mt-2 text-lg font-bold">This page wandered off</p>
      <p className="mt-1 max-w-md text-sm text-muted-foreground">
        The link may be old or mistyped. Try the shop — everything genuine is there.
      </p>
      <div className="mt-6 flex gap-3">
        <Button asChild><Link to="/"><Home className="h-4 w-4" /> Home</Link></Button>
        <Button variant="outline" asChild><Link to="/shop"><Search className="h-4 w-4" /> Browse shop</Link></Button>
      </div>
    </div>
  );
}
