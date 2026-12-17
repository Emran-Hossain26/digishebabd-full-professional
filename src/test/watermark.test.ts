import { describe, expect, it } from "vitest";
import { watermarkHtml } from "@/lib/demo-watermark";

describe("demo watermark", () => {
  it("stamps the viewer's email before </body>", () => {
    const out = watermarkHtml("<html><body><p>x</p></body></html>", "a@b.com");
    expect(out).toContain("data-dsb-wm");
    expect(decodeURIComponent(out)).toContain("a@b.com - DigiShebaBD demo");
    expect(out.indexOf("data-dsb-wm")).toBeLessThan(out.indexOf("</body>"));
  });
  it("is added only once, even when the server already stamped the page", () => {
    const once = watermarkHtml("<body></body>", "a@b.com");
    expect(watermarkHtml(once, "a@b.com").match(/data-dsb-wm/g)).toHaveLength(1);
  });
  it("works on a fragment without a body tag and escapes the email", () => {
    const out = watermarkHtml("<div>hi</div>", `x"<y>@z.com`);
    expect(out.startsWith("<div>hi</div>")).toBe(true);
    expect(out).not.toContain("<y>");
  });
  it("does nothing without a viewer", () => {
    expect(watermarkHtml("<body></body>", "")).toBe("<body></body>");
  });
});
