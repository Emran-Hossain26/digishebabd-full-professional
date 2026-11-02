// Key Pool admin (F1) — import license keys per product, watch availability,
// auto-delivery does the rest at payment confirmation.

import { useMemo, useState } from "react";
import { toast } from "sonner";
import { KeyRound, Plus, Search, Trash2, Upload } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { ConfirmButton } from "@/components/admin/bits";
import { useAuth } from "@/context/auth";
import { db, useData } from "@/data/store";
import { availableKeys } from "@/lib/keys";
import { formatDateTime } from "@/lib/format";

export function KeyPoolAdmin() {
  const pool = useData("keyPool");
  const products = useData("products");
  const { user } = useAuth();
  const [q, setQ] = useState("");
  const [productId, setProductId] = useState<string>("all");
  const [importFor, setImportFor] = useState<string | null>(null);
  const [importText, setImportText] = useState("");

  const availableByProduct = useMemo(() => {
    const map = new Map<string, { available: number; sold: number }>();
    for (const k of pool) {
      const cur = map.get(k.productId) ?? { available: 0, sold: 0 };
      if (k.status === "available") cur.available += 1;
      else cur.sold += 1;
      map.set(k.productId, cur);
    }
    return map;
  }, [pool]);

  const visible = useMemo(() => {
    const needle = q.toLowerCase().trim();
    return [...pool]
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .filter((k) => (productId === "all" ? true : k.productId === productId))
      .filter((k) => !needle || k.key.toLowerCase().includes(needle))
      .slice(0, 200);
  }, [pool, q, productId]);

  const runImport = async () => {
    if (!importFor) return;
    const count = await (async () => {
      const keys = importText.split("\n").map((s) => s.trim()).filter(Boolean);
      const items = keys.map((key) => ({
        id: `key_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}${Math.random().toString(36).slice(2, 6)}`,
        productId: importFor,
        key,
        status: "available" as const,
        createdAt: new Date().toISOString(),
      }));
      if (items.length === 0) return 0;
      await db.putMany("keyPool", items);
      return items.length;
    })();
    await db.logActivity(user?.email ?? "system", `Imported ${count} license keys`, importFor);
    setImportText("");
    setImportFor(null);
    if (count > 0) toast.success(`${count} keys added to the pool — auto-delivery is live`);
    else toast.error("Paste at least one key (one per line)");
  };

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">Key Pool</h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Upload license keys — when payment is confirmed, the system auto-assigns the next available key to the order.
          </p>
        </div>
        <Button onClick={() => setImportFor(products[0]?.id ?? "")}><Plus className="h-4 w-4" /> Import keys</Button>
      </div>

      {/* per-product overview */}
      <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {products.map((p) => {
          const st = availableByProduct.get(p.id) ?? { available: 0, sold: 0 };
          return (
            <Card key={p.id} className="pt-5">
              <CardContent>
                <div className="flex items-start justify-between gap-2">
                  <p className="line-clamp-2 min-h-10 text-sm font-bold">{p.name}</p>
                  <Switch
                    checked={!!p.autoStock}
                    onCheckedChange={async (v) => {
                      await db.patch("products", p.id, { autoStock: v, inStock: v ? st.available > 0 : p.inStock });
                      toast(v ? "Auto-stock from pool: ON" : "Auto-stock off");
                    }}
                    aria-label="Auto-stock from pool"
                  />
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  <Badge className="bg-emerald-600 text-white hover:bg-emerald-600">{st.available} available</Badge>
                  <Badge variant="secondary">{st.sold} sold</Badge>
                  {p.autoStock && <Badge className="bg-primary text-primary-foreground hover:bg-primary">Auto-stock</Badge>}
                </div>
                <Button variant="outline" size="sm" className="mt-3 w-full" onClick={() => { setImportFor(p.id); setImportText(""); }}>
                  <Upload className="h-3.5 w-3.5" /> Add keys
                </Button>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* pool table */}
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="relative min-w-52 flex-1 sm:max-w-xs">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search key…" className="pl-9 font-mono" />
        </div>
        <Select value={productId} onValueChange={setProductId}>
          <SelectTrigger className="w-56"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All products</SelectItem>
            {products.map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
          </SelectContent>
        </Select>
        <span className="text-sm text-muted-foreground">showing {visible.length} of {pool.length}</span>
      </div>

      <Card className="pt-0">
        <CardContent className="p-0">
          <div className="max-h-[480px] overflow-y-auto">
            <table className="w-full text-sm">
              <thead className="sticky top-0 bg-card">
                <tr className="border-b text-left text-[11px] uppercase tracking-wider text-muted-foreground">
                  <th className="px-4 py-2.5">Key</th>
                  <th className="px-4 py-2.5">Product</th>
                  <th className="px-4 py-2.5">Status</th>
                  <th className="px-4 py-2.5">Added</th>
                  <th className="px-4 py-2.5 text-right">—</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((k) => (
                  <tr key={k.id} className="border-b last:border-0">
                    <td className="px-4 py-2 font-mono text-xs">{k.key}</td>
                    <td className="px-4 py-2 text-xs">{products.find((p) => p.id === k.productId)?.name ?? k.productId}</td>
                    <td className="px-4 py-2">
                      {k.status === "available"
                        ? <Badge className="bg-emerald-600 text-white hover:bg-emerald-600">Available</Badge>
                        : <Badge variant="secondary">Sold {k.orderId ? `· ${k.orderId.slice(0, 10)}…` : ""}</Badge>}
                    </td>
                    <td className="px-4 py-2 text-xs text-muted-foreground">{formatDateTime(k.createdAt)}</td>
                    <td className="px-4 py-2 text-right">
                      {k.status === "available" && (
                        <ConfirmButton
                          className="h-7 w-7 text-destructive hover:text-destructive"
                          onConfirm={async () => {
                            await db.remove("keyPool", k.id);
                            toast.success("Key removed");
                          }}
                          title="Remove this key?"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </ConfirmButton>
                      )}
                    </td>
                  </tr>
                ))}
                {visible.length === 0 && (
                  <tr><td colSpan={5} className="px-4 py-10 text-center text-muted-foreground">
                    <KeyRound className="mx-auto mb-2 h-8 w-8 opacity-40" /> No keys match. Import some!
                  </td></tr>
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      <Dialog open={!!importFor} onOpenChange={(open) => !open && setImportFor(null)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader><DialogTitle>Import license keys</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label>Product</Label>
              <Select value={importFor ?? undefined} onValueChange={setImportFor}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {products.map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Keys (one per line)</Label>
              <Textarea
                value={importText}
                onChange={(e) => setImportText(e.target.value)}
                rows={8}
                className="font-mono text-xs"
                placeholder={"XXXXX-XXXXX-XXXXX-001\nXXXXX-XXXXX-XXXXX-002"}
              />
              <p className="text-xs text-muted-foreground">{importText.split("\n").filter((s) => s.trim()).length} key(s) detected</p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setImportFor(null)}>Cancel</Button>
            <Button onClick={runImport}><Upload className="h-4 w-4" /> Import</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
