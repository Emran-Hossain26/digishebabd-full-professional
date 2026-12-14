// Live chat widget (F27) — injects Tawk.to when configured by the admin,
// otherwise nothing renders. Config: Site Settings → Integrations.

import { useEffect } from "react";
import { useSettings } from "@/data/store";
import { useConsent } from "@/lib/consent";

export function LiveChat() {
  const settings = useSettings();
  const { enabled, propertyId } = settings.integrations.livechat;
  const consent = useConsent();

  useEffect(() => {
    if (!enabled || !propertyId || consent !== "all") return;
    if (document.querySelector("script[data-digisheba-livechat]")) return;
    const s = document.createElement("script");
    s.src = `https://embed.tawk.to/${propertyId}/default`;
    s.async = true;
    s.dataset.digishebaLivechat = "1";
    s.charset = "UTF-8";
    s.setAttribute("crossorigin", "*");
    document.body.appendChild(s);
    return () => {
      s.remove();
    };
  }, [enabled, propertyId, consent]);

  return null;
}
