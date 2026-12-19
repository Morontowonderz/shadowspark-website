import CheckoutClient from "../[leadId]/CheckoutClient";

export default function NewCheckoutPage() {
  return (
    <main className="min-h-screen bg-[#050505]">
      <div className="mx-auto grid max-w-5xl gap-8 px-4 py-12 lg:grid-cols-[1fr_0.65fr] lg:items-start">
        <CheckoutClient />
        <aside className="rounded-2xl border border-zinc-800 bg-zinc-950 p-6">
          <h2 className="font-bold text-white">How payment works</h2>
          <ol className="mt-4 list-decimal space-y-3 pl-5 text-sm text-zinc-300">
            <li>Submit your demo request for review.</li>
            <li>Receive the quoted amount, bank details and payment reference directly from ShadowSpark.</li>
            <li>Transfer the agreed amount to the verified account and provide the reference to our team.</li>
            <li>We reconcile receipt against the bank statement before confirming payment and preparing your demo.</li>
          </ol>
          <p className="mt-5 text-sm text-zinc-400">No payment is collected on this page.</p>
        </aside>
      </div>
    </main>
  );
}
