"use client";

import { useState } from "react";
import { toast } from "sonner";

type Issued = { paymentId: string; reference: string; amountKobo: number; bank: string; accountName: string; accountNumber: string };
type Pending = { paymentId: string; reference: string; amountKobo: number };

export default function ManualTransferControls({ leadId, pending, onIssued, onConfirmed }: {
  leadId: string;
  pending: Pending | null;
  onIssued: (payment: Pending) => void;
  onConfirmed: (demoSlug: string | null) => void;
}) {
  const [amount, setAmount] = useState(pending ? (pending.amountKobo / 100).toFixed(2) : "");
  const [instructions, setInstructions] = useState<Issued | null>(null);
  const [received, setReceived] = useState("");
  const [bankReference, setBankReference] = useState("");
  const [verified, setVerified] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function perform(body: unknown) {
    const response = await fetch(`/api/operator/manual-transfer/${encodeURIComponent(leadId)}`, {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Manual transfer operation failed.");
    return data;
  }

  async function issue(event: React.FormEvent) {
    event.preventDefault(); setError(""); setBusy(true);
    try {
      const data: Issued = await perform({ action: "issue", amountNgn: amount });
      setInstructions(data);
      onIssued({ paymentId: data.paymentId, reference: data.reference, amountKobo: data.amountKobo });
      toast.success("Instructions prepared. Send them to the verified customer yourself.");
    } catch (err) { setError(err instanceof Error ? err.message : "Unable to issue instructions."); }
    finally { setBusy(false); }
  }

  async function confirm(event: React.FormEvent) {
    event.preventDefault();
    if (!pending || !verified) return;
    setError(""); setBusy(true);
    try {
      const data = await perform({ action: "confirm", paymentId: pending.paymentId, receivedNgn: received, bankReference, verified });
      if (data.paid !== true) throw new Error("No confirmed payment was returned.");
      setInstructions(null); setVerified(false); setBankReference(""); setReceived("");
      onConfirmed(data.demoSlug ?? null);
      toast.success(data.demoSlug ? "Transfer reconciled; existing demo approved." : "Transfer reconciled; demo still needs provisioning.");
    } catch (err) { setError(err instanceof Error ? err.message : "Unable to reconcile transfer."); }
    finally { setBusy(false); }
  }

  const message = instructions ? `ShadowSpark Technologies — manual transfer\nAmount: ₦${(instructions.amountKobo / 100).toFixed(2)}\nBank: ${instructions.bank}\nAccount name: ${instructions.accountName}\nAccount number: ${instructions.accountNumber}\nPayment reference: ${instructions.reference}\nVerify the receiving account before transferring. Payment is pending until our team reconciles receipt.` : "";
  const field = "w-full rounded-md border border-zinc-700 bg-zinc-950 p-2 text-sm text-white";
  return (
    <details className="w-full rounded-lg border border-zinc-700 p-3 text-xs text-zinc-200" open={pending ? true : undefined}>
      <summary className="cursor-pointer font-semibold text-cyan-300">{pending ? "Manual transfer pending" : "Issue manual transfer"}</summary>
      <form onSubmit={issue} className="mt-3 space-y-2">
        <label className="block">Agreed amount (₦)<input className={field} inputMode="decimal" required maxLength={12} value={amount} onChange={(event) => setAmount(event.target.value)} readOnly={Boolean(pending)} /></label>
        <button disabled={busy} className="rounded-md border border-cyan-400/40 px-3 py-2 text-cyan-300 disabled:opacity-50" type="submit">{pending ? "Retrieve instructions" : "Prepare account instructions"}</button>
      </form>
      {instructions && <div className="mt-3 space-y-2">
        <p className="text-zinc-400">Send only to the verified customer. Nothing is sent automatically.</p>
        <textarea readOnly className={`${field} min-h-44`} aria-label="Manual transfer instructions" value={message} />
        <button type="button" onClick={async () => { try { await navigator.clipboard.writeText(message); toast.success("Instructions copied"); } catch { setError("Copy failed. Select the instructions and copy them manually."); } }} className="rounded-md border border-zinc-600 px-3 py-2">Copy instructions</button>
      </div>}
      {pending && <form onSubmit={confirm} className="mt-4 space-y-2 border-t border-zinc-700 pt-3">
        <p>Expected: ₦{(pending.amountKobo / 100).toFixed(2)}</p>
        <label className="block">Amount received (₦)<input className={field} required inputMode="decimal" value={received} maxLength={12} onChange={(event) => setReceived(event.target.value)} /></label>
        <label className="block">Bank statement transaction reference<input className={field} required minLength={6} maxLength={120} value={bankReference} onChange={(event) => setBankReference(event.target.value)} /></label>
        <label className="flex items-start gap-2"><input required type="checkbox" checked={verified} onChange={(event) => setVerified(event.target.checked)} /><span>I have checked the credited transfer and amount against the receiving bank statement, not just a screenshot.</span></label>
        <button type="submit" disabled={busy || !verified} className="rounded-md bg-emerald-600 px-3 py-2 font-semibold text-white disabled:opacity-50">Confirm received transfer</button>
      </form>}
      {error && <p className="mt-2 text-red-300" role="alert">{error}</p>}
    </details>
  );
}
