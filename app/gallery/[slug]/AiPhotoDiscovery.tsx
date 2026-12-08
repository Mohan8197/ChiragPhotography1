"use client";

import { useState } from "react";

export default function AiPhotoDiscovery() {
  const [photoName, setPhotoName] = useState("");
  const [consent, setConsent] = useState(false);
  const [notice, setNotice] = useState("");

  return (
    <section className="mx-auto my-12 max-w-4xl border border-[#d8d0c4] bg-white p-6 shadow-sm sm:p-9">
      <div className="text-center">
        <p className="text-[10px] uppercase tracking-[.25em] text-[#9a8058]">A smarter way to find your memories</p>
        <h2 className="mt-3 font-serif text-3xl sm:text-4xl">Find My Photos</h2>
        <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-[#827c72]">Upload a clear selfie to help find photographs of you across this event gallery.</p>
      </div>

      <div className="mx-auto mt-7 max-w-xl space-y-4">
        <label className="block border border-dashed border-[#cfc4b2] bg-[#fbfaf7] p-6 text-center">
          <span className="block text-sm font-medium">Choose a selfie</span>
          <span className="mt-1 block text-xs text-[#827c72]">Use a clear, front-facing photo. JPG, PNG or WebP.</span>
          <input
            className="mx-auto mt-4 block max-w-full text-xs"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={(event) => {
              setPhotoName(event.target.files?.[0]?.name || "");
              setNotice("");
            }}
          />
          {photoName && <span className="mt-2 block truncate text-xs text-[#8b7658]">{photoName}</span>}
        </label>

        <label className="flex items-start gap-3 text-xs leading-5 text-[#625b52]">
          <input className="mt-1" type="checkbox" checked={consent} onChange={(event) => setConsent(event.target.checked)} />
          <span>I agree to use this selfie for face matching within this event gallery. I understand it should be processed securely and deleted according to the gallery's privacy policy.</span>
        </label>

        <button
          type="button"
          disabled={!photoName || !consent}
          onClick={() => setNotice("AI matching is not connected yet. Your selfie has not been uploaded or processed.")}
          className="w-full bg-[#30251f] px-5 py-3 text-xs uppercase tracking-[.16em] text-white disabled:cursor-not-allowed disabled:opacity-40"
        >
          Find my photos
        </button>
        {notice && <p role="status" className="border border-[#d8d0c4] bg-[#f7f4ed] p-3 text-center text-xs text-[#625b52]">{notice}</p>}
        <p className="text-center text-[10px] leading-5 text-[#827c72]">Preview only. AI face matching is not active, and this page does not upload or store your selfie.</p>
      </div>
    </section>
  );
}
