import Script from "next/script";

/**
 * Shared by every page through the root layout. Keep this bootstrap independent
 * of application sessions, form values and the retired first-party chat APIs.
 * Next deduplicates the bootstrap; the DOM guard also handles repeat execution.
 */
export default function TawkChat() {
  return (
    <Script id="tawk-chat-bootstrap" strategy="afterInteractive">
      {`
        (function () {
          var src = "https://embed.tawk.to/6b0c0ad4bd9d353d05b0dc2b/1k8jgkkr6";
          if (
            document.getElementById("tawk-chat-embed") ||
            document.querySelector('script[src="' + src + '"]')
          ) return;

          window.Tawk_API = window.Tawk_API || {};
          window.Tawk_LoadStart = window.Tawk_LoadStart || new Date();

          var script = document.createElement("script");
          script.id = "tawk-chat-embed";
          script.async = true;
          script.src = src;
          script.charset = "UTF-8";
          script.setAttribute("crossorigin", "*");
          document.head.appendChild(script);
        })();
      `}
    </Script>
  );
}
