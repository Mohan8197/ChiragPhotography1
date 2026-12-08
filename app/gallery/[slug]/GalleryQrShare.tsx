"use client";

import { useEffect, useState } from "react";

export default function GalleryQrShare() {
  const [galleryUrl, setGalleryUrl] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setGalleryUrl(window.location.href);
  }, []);

  const qrUrl = galleryUrl
    ? `https://api.qrserver.com/v1/create-qr-code/?size=320x320&margin=12&data=${encodeURIComponent(galleryUrl)}`
    : "";

  async function copyLink() {
    if (!galleryUrl) return;
    try {
      await navigator.clipboard.writeText(galleryUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  }

  return (
    <section className="mx-auto mt-12 max-w-5xl border border-[#ded6c9] bg-[#fbfaf7] px-5 py-9 sm:px-8">
      <div className="grid items-center gap-8 sm:grid-cols-[1fr_220px]">
        <div>
          <p className="text-[10px] uppercase tracking-[.25em] text-[#9a8058]">Share the memories</p>
          <h2 className="mt-3 font-serif text-3xl">Your gallery, one scan away.</h2>
          <p className="mt-3 max-w-xl text-sm leading-6 text-[#827c72]">Share this event gallery with family and friends. They can scan the QR code with their phone camera to open this gallery link.</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <button type="button" onClick={copyLink} disabled={!galleryUrl} className="bg-[#30251f] px-5 py-3 text-xs uppercase tracking-[.12em] text-white disabled:opacity-50">
              {copied ? "Link copied" : "Copy gallery link"}
            </button>
            <button type="button" onClick={() => window.print()} className="border border-[#cfc4b2] px-5 py-3 text-xs uppercase tracking-[.12em] text-[#30251f]">
              Print QR card
            </button>
          </div>
          <p className="mt-3 break-all text-[10px] text-[#9a9185]">{galleryUrl || "Preparing your gallery link…"}</p>
        </div>
        <div className="mx-auto w-full max-w-[220px] bg-white p-3 text-center shadow-sm print:shadow-none">
          {qrUrl ? (
            // QR code contains only this gallery's current URL.
            // eslint-disable-next-line @next/next/no-img-element
            <img src={qrUrl} alt="QR code for this photo gallery" className="aspect-square w-full" />
          ) : (
            <div className="aspect-square animate-pulse bg-[#eee8de]" />
          )}
          <p className="mt-2 text-[9px] uppercase tracking-[.18em] text-[#9a8058]">Scan to view gallery</p>
        </div>
      </div>
      <style jsx>{`
        @media print {
          body * { visibility: hidden !important; }
          section, section * { visibility: visible !important; }
          section { position: absolute; inset: 0; width: 100%; border: 0; }
          button { display: none !important; }
        }
      `}</style>
    </section>
  );
}
