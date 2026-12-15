/** Public links for ShadowSpark's shipped apps. Keep these pointing at pages we control. */
export const MORNICA = {
  name: "Moronto Music (Mornica)",
  tagline:
    "An offline-first music player for the songs already on your phone. No account, no internet permission, no streaming.",
  version: "1.0.2",
  status: "Internal testing. Not yet on Google Play.",
  downloadPage: "https://morontowonderz.github.io/Moronto-music-app/download.html",
  homePage: "https://morontowonderz.github.io/Moronto-music-app/",
  privacyPolicy: "https://morontowonderz.github.io/Moronto-music-app/privacy-policy.html",
  previewImage: "/products/mornica-preview.png",
  sha256: "782815e2ede3176d497ce9337bdea160c02f89dceadc697f4ef27621da8a270f",
  demoVideo: "/products/mornica-demo.mp4",
  demoPoster: "/products/mornica-demo-poster.jpg",
  screenshots: [
    { src: "/products/mornica-library.webp", alt: "Mornica library screen with local tracks and studio templates" },
    { src: "/products/mornica-crossfade.webp", alt: "Mornica crossfade set to 8 seconds" },
    { src: "/products/mornica-eq.webp", alt: "Mornica 10-band equaliser on the Afrobeats Punch preset" },
    { src: "/products/mornica-sleep.webp", alt: "Mornica sleep timer armed" },
  ],
  highlights: [
    "Imports the audio already on your phone through the Android file picker",
    "Background playback with media notification and lock-screen controls",
    "Smooth crossfade from 0 to 12 seconds",
    "10-band equaliser with presets",
    "Sleep timer and resumable queues",
    "No sign-in, no ads, and no INTERNET permission",
  ],
} as const;
