// Contact page — messages land in Admin → Messages inbox.

import { useState } from "react";
import { Clock3, Mail, MapPin, MessageCircle, Phone, Send } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useSettings } from "@/data/store";
import { db } from "@/data/store";
import { usePageMeta } from "@/lib/seo";
import { uid } from "@/data/ids";
import { isValidEmail } from "@/lib/checkout";

export function ContactPage() {
  const s = useSettings();
  usePageMeta("Contact Us", "Reach DigiSheba BD support — WhatsApp, phone, email or the form.");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 3) return toast.error("Please enter your name");
    if (!isValidEmail(email)) return toast.error("Please enter a valid email");
    if (subject.trim().length < 3) return toast.error("Please add a subject");
    if (message.trim().length < 10) return toast.error("Please write a bit more so we can help");
    setBusy(true);
    await db.put("messages", {
      id: uid("msg"),
      name: name.trim(),
      email: email.trim(),
      subject: subject.trim(),
      message: message.trim(),
      read: false,
      createdAt: new Date().toISOString(),
    });
    await db.logActivity(email.trim(), "Contact form message", subject.trim());
    setBusy(false);
    setName("");
    setEmail("");
    setSubject("");
    setMessage("");
    toast.success("Message sent! We usually reply within a few hours (9am–11pm).");
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-12">
      <div className="text-center">
        <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Contact Us</h1>
        <p className="mt-2 text-muted-foreground">Questions about an order, payment or product? We're here 9am–11pm.</p>
      </div>

      <div className="mt-10 grid gap-6 lg:grid-cols-[1fr_340px]">
        <Card className="pt-6">
          <CardContent>
            <form onSubmit={send} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="ct-name">Your name</Label>
                  <Input id="ct-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Rakib Hasan" />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="ct-email">Email</Label>
                  <Input id="ct-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@email.com" />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ct-subject">Subject</Label>
                <Input id="ct-subject" value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="e.g. Order DS-260130-A7K2 not delivered" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ct-msg">Message</Label>
                <Textarea id="ct-msg" value={message} onChange={(e) => setMessage(e.target.value)} rows={6} placeholder="Tell us what happened — include your order code if you have one." />
              </div>
              <Button type="submit" size="lg" disabled={busy}>
                <Send className="h-4 w-4" /> {busy ? "Sending…" : "Send message"}
              </Button>
            </form>
          </CardContent>
        </Card>

        <div className="space-y-4">
          <Card className="pt-6"><CardContent className="space-y-4 text-sm">
            <p className="flex items-start gap-3"><Phone className="mt-0.5 h-4 w-4 shrink-0 text-primary" /><span><span className="font-bold">Hotline</span><br />{s.contactPhone}</span></p>
            <p className="flex items-start gap-3"><Mail className="mt-0.5 h-4 w-4 shrink-0 text-primary" /><span><span className="font-bold">Email</span><br />{s.contactEmail}</span></p>
            <p className="flex items-start gap-3"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" /><span><span className="font-bold">Address</span><br />{s.contactAddress}</span></p>
            <p className="flex items-start gap-3"><Clock3 className="mt-0.5 h-4 w-4 shrink-0 text-primary" /><span><span className="font-bold">Support hours</span><br />Every day, 9:00am – 11:00pm</span></p>
          </CardContent></Card>

          {s.payments.whatsapp.enabled && (
            <a
              href={`https://wa.me/${s.payments.whatsapp.number}?text=${encodeURIComponent(`Hello ${s.siteName}, I need help with...`)}`}
              target="_blank"
              rel="noreferrer"
              className="block rounded-2xl bg-emerald-500 px-6 py-5 text-center font-bold text-white shadow-lg transition hover:bg-emerald-600"
            >
              <MessageCircle className="mr-2 inline h-5 w-5" /> Chat on WhatsApp
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
