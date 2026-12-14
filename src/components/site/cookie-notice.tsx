// Small cookie notice. Choosing "Essential only" keeps optional third-party tools such as live chat off.
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useBi } from "@/lib/bi";
import { setConsent, useConsent } from "@/lib/consent";

export function CookieNotice() {
  const { tr } = useBi();
  const consent = useConsent();
  if (consent) return null;
  return (
    <div role="dialog" aria-label={tr("Cookie notice", "কুকি বিজ্ঞপ্তি")} className="fixed inset-x-3 bottom-[4.75rem] z-[60] mx-auto max-w-xl rounded-2xl border border-border bg-card p-4 shadow-xl lg:bottom-4 lg:left-4 lg:right-auto lg:mx-0">
      <p className="text-sm leading-relaxed text-muted-foreground">
        {tr(
          "We use essential cookies to run the site. With your OK we also load optional tools such as live chat.",
          "সাইট চালাতে আমরা প্রয়োজনীয় কুকি ব্যবহার করি। আপনার সম্মতিতে লাইভ চ্যাটের মতো ঐচ্ছিক টুলও লোড হবে।",
        )}{" "}
        <Link to="/page/privacy" className="font-semibold text-foreground underline">{tr("Privacy policy", "গোপনীয়তা নীতি")}</Link>
      </p>
      <div className="mt-3 flex gap-2">
        <Button size="sm" onClick={() => setConsent("all")}>{tr("Accept all", "সব গ্রহণ")}</Button>
        <Button size="sm" variant="outline" onClick={() => setConsent("essential")}>{tr("Essential only", "শুধু প্রয়োজনীয়")}</Button>
      </div>
    </div>
  );
}
