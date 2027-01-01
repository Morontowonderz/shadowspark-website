import Link from "next/link";

export default async function CheckoutSuccessPage(
  _props: { searchParams?: Promise<{ reference?: string }> },
) {
  void _props;
  return (
    <main className="min-h-screen bg-[#0A0A0A] flex items-center justify-center p-6">
      <section className="max-w-md w-full rounded-[2.5rem] border border-zinc-800 bg-zinc-950/90 p-10 text-center">
        <h1 className="text-3xl font-black text-white mb-4">Payment not confirmed</h1>
        <p className="text-zinc-400 mb-10 leading-relaxed">
          Online checkout is currently unavailable. Please contact ShadowSpark for
          payment instructions or assistance reconciling a previous payment.
        </p>
        <Link href="/contact" className="inline-flex w-full items-center justify-center rounded-full bg-emerald-600 px-6 py-4 text-lg font-bold text-white transition hover:bg-emerald-500">
          Contact ShadowSpark
        </Link>
      </section>
    </main>
  );
}
