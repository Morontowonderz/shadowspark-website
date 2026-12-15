import Image from "next/image";
import { Download, Music2, ShieldCheck } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { MORNICA } from "@/lib/products";

/** Home page section showcasing the Moronto Music (Mornica) Android app. */
export function MornicaProduct() {
  return (
    <section
      id="moronto-music"
      aria-labelledby="moronto-music-title"
      className="border-y border-slate-800 bg-slate-950 px-4 py-20 text-slate-50 sm:px-6 lg:px-8"
    >
      <div className="mx-auto grid max-w-6xl items-center gap-10 lg:grid-cols-2">
        <div>
          <Badge variant="outline" className="mb-4 border-violet-400/40 text-violet-300">
            New product · Android
          </Badge>
          <h2 id="moronto-music-title" className="text-3xl font-bold tracking-tight sm:text-4xl">
            {MORNICA.name}
          </h2>
          <p className="mt-4 text-lg text-slate-300">{MORNICA.tagline}</p>
          <ul className="mt-6 space-y-3 text-slate-300">
            {MORNICA.highlights.map((item) => (
              <li key={item} className="flex gap-3">
                <Music2 aria-hidden="true" className="mt-1 h-4 w-4 shrink-0 text-violet-300" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
            <a
              href={MORNICA.downloadPage}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-6 py-3 font-semibold text-white transition hover:bg-violet-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-300"
            >
              <Download aria-hidden="true" className="h-5 w-5" />
              Download APK (v{MORNICA.version})
            </a>
            <a
              href={MORNICA.privacyPolicy}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 text-sm text-slate-400 underline-offset-4 hover:text-slate-200 hover:underline"
            >
              <ShieldCheck aria-hidden="true" className="h-4 w-4" />
              Privacy policy
            </a>
          </div>
          <p className="mt-4 text-sm text-slate-500">
            {MORNICA.status} Version {MORNICA.version}. SHA-256{" "}
            <code className="break-all text-xs">{MORNICA.sha256}</code>
          </p>
        </div>
        <div className="flex flex-col items-center gap-3">
          <video
            className="w-full max-w-[280px] rounded-[2rem] border-4 border-slate-800 shadow-2xl shadow-violet-900/30"
            src={MORNICA.demoVideo}
            poster={MORNICA.demoPoster}
            autoPlay
            muted
            loop
            playsInline
            controls
            preload="metadata"
            aria-label="Mornica demo: real-device playback, media notification and lock screen"
          />
          <p className="text-xs text-slate-500">Recorded on a real Android device (muted)</p>
        </div>
      </div>
      <div className="mx-auto mt-12 grid max-w-6xl grid-cols-2 gap-4 sm:grid-cols-4">
        {MORNICA.screenshots.map((shot) => (
          <Image
            key={shot.src}
            src={shot.src}
            alt={shot.alt}
            width={360}
            height={750}
            loading="lazy"
            className="h-auto w-full rounded-2xl border border-slate-800"
          />
        ))}
      </div>
    </section>
  );
}
