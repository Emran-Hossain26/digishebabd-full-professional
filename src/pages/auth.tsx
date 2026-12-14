// Sign in / Register — local auth mode with demo credentials hint.

import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { Eye, EyeOff, Info, LogIn, ShieldCheck, UserPlus, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/context/auth";
import { db } from "@/data/store";
import { CLOUD_MODE, getSupabase } from "@/data/supabase-client";
import { useCart } from "@/context/cart";
import { usePageMeta } from "@/lib/seo";
import { isValidBdPhone, isValidEmail } from "@/lib/checkout";

function GoogleButton({ redirect }: { redirect: string }) {
  return (
    <Button
      type="button"
      variant="outline"
      className="w-full"
      onClick={async () => {
        if (CLOUD_MODE && db.getSettings().integrations.googleLogin.enabled) {
          const sb = await getSupabase();
          const { error } = await sb.auth.signInWithOAuth({ provider: "google", options: { redirectTo: `${window.location.origin}${redirect}` } });
          if (error) toast.error(error.message);
        } else if (db.getSettings().integrations.googleLogin.enabled) {
          toast.info("Google login activates with Supabase Auth — connect your Supabase project first (see docs).");
        } else {
          toast.info("Enable Google login in Admin → Site Settings → Integrations (requires Supabase Auth).");
        }
      }}
    >
      <svg viewBox="0 0 24 24" className="h-4 w-4"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.27-4.74 3.27-8.1z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23z"/><path fill="#FBBC05" d="M5.84 14.1a6.6 6.6 0 0 1 0-4.2V7.06H2.18a11 11 0 0 0 0 9.88l3.66-2.84z"/><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15A11 11 0 0 0 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/></svg>
      Continue with Google
    </Button>
  );
}

export function AuthPage() {
  usePageMeta("Sign in", undefined, undefined, { noindex: true });
  const { login, register, logout } = useAuth();
  const { setCartOpen } = useCart();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const redirect = params.get("redirect") ?? "/account";
  const [showPw, setShowPw] = useState(false);

  // Sign in state
  const [liEmail, setLiEmail] = useState("");
  const [liPw, setLiPw] = useState("");
  const [liErr, setLiErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [twofa, setTwofa] = useState<{ email: string; password: string } | null>(null);
  const [totpInput, setTotpInput] = useState("");

  // Register state
  const [rName, setRName] = useState("");
  const [rEmail, setREmail] = useState("");
  const [rPhone, setRPhone] = useState("");
  const [rPw, setRPw] = useState("");
  const [rErr, setRErr] = useState<string | null>(null);

  const doLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setLiErr(null);
    const res = await login(liEmail, liPw);
    setBusy(false);
    if (!res.ok) return setLiErr(res.error ?? "Sign in failed");
    // 2FA users: password alone is not enough — but login() already set the
    // session, so verify the TOTP against the live user and lock again if wrong.
    const users = db.list("users");
    const u = users.find((x) => x.email.toLowerCase() === liEmail.trim().toLowerCase());
    if (u?.twoFactor?.enabled) {
      const { verifyTotp } = await import("@/lib/totp");
      const ok = await verifyTotp(u.twoFactor.secret, totpInput);
      if (!ok) {
        await logout();
        setTwofa({ email: liEmail, password: liPw });
        setLiErr("Wrong 2FA code — enter the current 6-digit code from your app");
        return;
      }
    }
    toast.success("Welcome back!");
    setCartOpen(false);
    navigate(redirect);
  };

  const doRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (rName.trim().length < 3) return setRErr("Please enter your full name");
    if (!isValidEmail(rEmail)) return setRErr("Enter a valid email address");
    if (!isValidBdPhone(rPhone)) return setRErr("Enter a valid BD mobile number (017XXXXXXXX)");
    if (rPw.length < 6) return setRErr("Password must be at least 6 characters");
    setBusy(true);
    setRErr(null);
    const res = await register(rName, rEmail, rPhone, rPw);
    setBusy(false);
    if (!res.ok) return setRErr(res.error ?? "Registration failed");
    if (res.notice) return void toast.success(res.notice, { duration: 8000 });
    toast.success("Account created — welcome to Digital Sheba BD.");
    navigate(redirect);
  };

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <div className="mb-6 text-center">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-primary text-primary-foreground">
          <Zap className="h-7 w-7" />
        </span>
        <h1 className="mt-4 text-2xl font-extrabold tracking-tight">Welcome to your account</h1>
        <p className="mt-1 text-sm text-muted-foreground">Track orders, store license keys, manage your wishlist.</p>
      </div>

      <Tabs defaultValue="signin">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="signin"><LogIn className="mr-1.5 h-4 w-4" /> Sign in</TabsTrigger>
          <TabsTrigger value="register"><UserPlus className="mr-1.5 h-4 w-4" /> Register</TabsTrigger>
        </TabsList>

        <TabsContent value="signin">
          <Card className="mt-3 pt-6">
            <CardContent>
              <form onSubmit={doLogin} className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="li-email">Email</Label>
                  <Input id="li-email" type="email" value={liEmail} onChange={(e) => setLiEmail(e.target.value)} placeholder="you@email.com" autoComplete="email" />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="li-pw">Password</Label>
                  <div className="relative">
                    <Input id="li-pw" type={showPw ? "text" : "password"} value={liPw} onChange={(e) => setLiPw(e.target.value)} placeholder="••••••••" autoComplete="current-password" className="pr-10" />
                    <button type="button" aria-label="Show password" className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground" onClick={() => setShowPw(!showPw)}>
                      {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
                {liErr && <p className="text-sm font-medium text-destructive">{liErr}</p>}
                {!CLOUD_MODE && (
                  <div className="space-y-1.5">
                    <Label htmlFor="li-totp">Two-factor code (if enabled)</Label>
                    <Input id="li-totp" value={totpInput} onChange={(e) => setTotpInput(e.target.value.replace(/\D/g, "").slice(0, 6))} placeholder="123456" className="font-mono" inputMode="numeric" />
                  </div>
                )}
                <Button type="submit" className="w-full" size="lg" disabled={busy}>{busy ? "Signing in…" : "Sign in"}</Button>
                <GoogleButton redirect={redirect} />
              </form>

              {import.meta.env.DEV && !CLOUD_MODE && (
              <div className="mt-4 flex items-start gap-2 rounded-lg bg-accent px-3 py-2.5 text-xs text-accent-foreground">
                <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
                <div>
                  <p className="font-bold">Demo accounts (local mode)</p>
                  <p>Super admin — <code className="font-mono">engremran.it@gmail.com</code> / <code className="font-mono">Admin@123</code></p>
                  <p>Customer — <code className="font-mono">customer@demo.com</code> / <code className="font-mono">Demo@123</code></p>
                  <p className="mt-1 flex items-center gap-1"><ShieldCheck className="h-3 w-3" /> Admins can enable 2FA in Site Settings → Security.</p>
                </div>
              </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="register">
          <Card className="mt-3 pt-6">
            <CardContent>
              <form onSubmit={doRegister} className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="r-name">Full name</Label>
                  <Input id="r-name" value={rName} onChange={(e) => setRName(e.target.value)} placeholder="e.g. Rakib Hasan" autoComplete="name" />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="r-email">Email</Label>
                  <Input id="r-email" type="email" value={rEmail} onChange={(e) => setREmail(e.target.value)} placeholder="you@email.com" autoComplete="email" />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="r-phone">Mobile number</Label>
                  <Input id="r-phone" value={rPhone} onChange={(e) => setRPhone(e.target.value)} placeholder="017XXXXXXXX" inputMode="tel" autoComplete="tel" />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="r-pw">Password</Label>
                  <Input id="r-pw" type="password" value={rPw} onChange={(e) => setRPw(e.target.value)} placeholder="Min 6 characters" autoComplete="new-password" />
                </div>
                {rErr && <p className="text-sm font-medium text-destructive">{rErr}</p>}
                <Button type="submit" className="w-full" size="lg" disabled={busy}>{busy ? "Creating account…" : "Create account"}</Button>
                <div className="flex items-center gap-3 text-xs text-muted-foreground"><span className="h-px flex-1 bg-border" />or<span className="h-px flex-1 bg-border" /></div>
                <GoogleButton redirect={redirect} />
              </form>
              <p className="mt-3 text-center text-xs text-muted-foreground">
                By registering you agree to our <Link to="/page/terms" className="underline">Terms</Link> & <Link to="/page/privacy" className="underline">Privacy Policy</Link>.
              </p>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
