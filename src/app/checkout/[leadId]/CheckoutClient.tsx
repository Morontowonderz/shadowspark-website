'use client';
import { useState } from "react";
import { PRICING_PACKAGES } from "@/config/pricing";
import { Button } from "@/components/ui/button";

export default function CheckoutClient() {
  const [step, setStep] = useState<1 | 2>(1);
  const [companyName, setCompanyName] = useState("");
  const [email, setEmail] = useState("");
  const [goal, setGoal] = useState("");
  const [leadVolume, setLeadVolume] = useState("0-50");
  const [painPoint, setPainPoint] = useState("");
  const [packageId, setPackageId] = useState(PRICING_PACKAGES[0].id);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const selectedPackage = PRICING_PACKAGES.find(p => p.id === packageId);

  async function handleCheckout(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      // An enquiry only: an operator must issue the agreed transfer instructions.
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: companyName,
          email,
          company: companyName,
          monthlyLeadVolume: leadVolume,
          message: `Manual demo payment request. Package: ${packageId}. Goal: ${goal}. Pain point: ${painPoint}`,
        }),
      });
      const data = await response.json();
      if (!response.ok || data.success !== true) throw new Error(data.error || "Request could not be saved");
      setSubmitted(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Checkout failed");
    } finally {
      setLoading(false);
    }
  }

  if (submitted) return (
    <section className="max-w-xl mx-auto p-8 bg-zinc-900 rounded-xl border border-emerald-500/20" role="status">
      <h2 className="text-2xl font-bold text-white">Request received</h2>
      <p className="mt-3 text-zinc-300">Your request has been recorded. Our team will contact you with the agreed amount, verified account details and a unique payment reference. No payment has been confirmed.</p>
      <p className="mt-3 text-sm text-zinc-400">Do not transfer funds until you receive those instructions. Your demo will be activated only after our team confirms receipt and completes setup.</p>
    </section>
  );

  if (step === 1) {
    return (
      <div className="max-w-xl mx-auto p-8 bg-zinc-900 rounded-xl shadow-lg border border-zinc-800">
        <h2 className="text-2xl font-bold mb-2 text-white">Let{"'"}s Audit Your Needs</h2>
        <p className="text-zinc-500 mb-6">Tell us about your operations so we can configure your personalized demo environment.</p>
        
        <form onSubmit={(e) => { e.preventDefault(); setStep(2); }} className="space-y-4">
          <div>
            <label htmlFor="checkout-company" className="block text-sm font-medium mb-1 text-white">Company Name</label>
            <input
              id="checkout-company"
              required
              type="text"
              minLength={2}
              maxLength={100}
              value={companyName}
              onChange={e => setCompanyName(e.target.value)}
              className="w-full p-3 border border-zinc-700 rounded-md bg-transparent text-white focus:ring-2 focus:ring-emerald-500"
              placeholder="e.g. Acme Corp"
            />
          </div>

          <div>
            <label htmlFor="checkout-email" className="block text-sm font-medium mb-1 text-white">Email Address</label>
            <input
              id="checkout-email"
              required
              type="email"
              maxLength={254}
              value={email}
              onChange={e => setEmail(e.target.value)}
              className="w-full p-3 border border-zinc-700 rounded-md bg-transparent text-white focus:ring-2 focus:ring-emerald-500"
              placeholder="you@company.com"
            />
          </div>
          
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="checkout-volume" className="block text-sm font-medium mb-1 text-white">Monthly Lead Volume</label>
              <select
                id="checkout-volume"
                value={leadVolume}
                onChange={e => setLeadVolume(e.target.value)}
                className="w-full p-3 border border-zinc-700 rounded-md bg-transparent text-white"
              >
                <option value="0-50">0 - 50</option>
                <option value="51-200">51 - 200</option>
                <option value="200+">200+</option>
              </select>
            </div>
            <div>
              <label htmlFor="checkout-package" className="block text-sm font-medium mb-1 text-white">Target Package</label>
              <select
                id="checkout-package"
                value={packageId}
                onChange={e => setPackageId(e.target.value)}
                className="w-full p-3 border border-zinc-700 rounded-md bg-transparent text-white"
              >
                {PRICING_PACKAGES.map(p => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="checkout-painpoint" className="block text-sm font-medium mb-1 text-white">Biggest Operational Pain Point</label>
            <textarea
              id="checkout-painpoint"
              required
              value={painPoint}
              maxLength={1000}
              onChange={e => setPainPoint(e.target.value)}
              className="w-full p-3 border border-zinc-700 rounded-md bg-transparent text-white"
              rows={2}
              placeholder="e.g. Slow response times, lost leads..."
            />
          </div>

          <div>
            <label htmlFor="checkout-goal" className="block text-sm font-medium mb-1 text-white">Main Goal with AI</label>
            <textarea
              id="checkout-goal"
              required
              value={goal}
              maxLength={1000}
              onChange={e => setGoal(e.target.value)}
              className="w-full p-3 border border-zinc-700 rounded-md bg-transparent text-white"
              rows={2}
              placeholder="e.g. Automate qualification, 24/7 support..."
            />
          </div>
          
          <Button type="submit" className="w-full bg-emerald-600 text-white hover:bg-emerald-500 py-3 mt-4 rounded-md font-medium text-lg">
            Review Request
          </Button>
        </form>
      </div>
    );
  }

  return (
    <div className="max-w-xl mx-auto p-8 bg-zinc-900 rounded-xl shadow-lg border border-zinc-800">
      <h2 className="text-2xl font-bold mb-6 text-white">Review your demo request</h2>
      
      <div className="bg-emerald-950/20 p-5 rounded-lg mb-6 border border-emerald-500/20">
        <h3 className="font-semibold text-emerald-400 mb-2">Analysis for {companyName || "Your Company"}</h3>
        <p className="text-sm text-zinc-300 mb-3">
          You selected <strong>{selectedPackage?.name}</strong> for {leadVolume} monthly leads. Our team will review your goals and pain points before quoting payment.
        </p>
      </div>

      {/* Inline error display — replaces the previous browser alert() */}
      {error ? (
        <div className="mb-4 rounded-lg border border-red-500/30 bg-red-500/10 p-4" role="alert">
          <p className="text-sm text-red-400">{error}</p>
        </div>
      ) : null}

      <form onSubmit={handleCheckout} className="space-y-6">
        <div className="bg-zinc-800 p-5 rounded-lg border border-zinc-700">
          <div className="flex justify-between items-center mb-2">
            <span className="font-medium text-white">Manual bank transfer</span>
          </div>
          <p className="text-sm text-zinc-400 mb-4">
            A member of our team will manually issue the payment amount and account details. Submitting this request does not charge you or confirm payment.
          </p>
          
          <div className="flex items-start gap-3 mt-4 pt-4 border-t border-zinc-700">
            <input required type="checkbox" id="terms" checked={termsAccepted} onChange={e => setTermsAccepted(e.target.checked)} className="mt-1 w-4 h-4" />
            <label htmlFor="terms" className="text-sm text-zinc-400">
              I agree to be contacted about this demo request and understand that payment instructions will be provided separately.
            </label>
          </div>
        </div>

        <div className="flex gap-4">
          <Button type="button" onClick={() => setStep(1)} variant="outline" className="w-1/3">
            Back
          </Button>
          <Button disabled={loading || !termsAccepted} type="submit" className="w-2/3 bg-emerald-600 text-white hover:bg-emerald-500">
            {loading ? "Submitting..." : "Request Payment Instructions"}
          </Button>
        </div>
      </form>
    </div>
  );
}
