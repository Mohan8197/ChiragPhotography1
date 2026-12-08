"use client";

import { useState } from "react";

const moments = [
  { id: "photo-01", label: "The celebration", shape: "col-span-2 row-span-2 min-h-[300px]", tone: "from-[#d8cbb7] via-[#b7a58c] to-[#756452]" },
  { id: "photo-02", label: "Little details", shape: "min-h-[145px]", tone: "from-[#d5c3ad] via-[#aa9276] to-[#685544]" },
  { id: "photo-03", label: "Together", shape: "min-h-[145px]", tone: "from-[#cbbda8] via-[#9b846b] to-[#514239]" },
  { id: "photo-04", label: "The ceremony", shape: "min-h-[145px]", tone: "from-[#dfd2c0] via-[#b69d7f] to-[#75604c]" },
  { id: "photo-05", label: "Forever begins", shape: "min-h-[145px]", tone: "from-[#c8b59c] via-[#987e61] to-[#514237]" },
  { id: "photo-06", label: "A joyful moment", shape: "col-span-2 min-h-[190px]", tone: "from-[#d7c7b1] via-[#aa9276] to-[#675442]" },
];

export default function ClientPhotoSelection() {
  const [selected, setSelected] = useState<string[]>([]);
  const [favourites, setFavourites] = useState<string[]>([]);
  const [notice, setNotice] = useState("");

  const toggle = (id: string) => {
    setNotice("");
    setSelected((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]);
  };

  const toggleFavourite = (id: string) => {
    setFavourites((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]);
  };

  return (
    <div>
      <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <p className="text-[10px] uppercase tracking-[.2em] text-[#9a8058]">Your album shortlist</p>
          <h3 className="mt-1 font-serif text-2xl">Select your photographs</h3>
          <p className="mt-1 text-xs text-[#827c72]">Choose the photographs you would like included in your album. You can also save favourites.</p>
        </div>
        <div className="flex gap-4 text-xs text-[#625b52]">
          <span><strong className="text-[#30251f]">{selected.length}</strong> selected</span>
          <span><strong className="text-[#30251f]">{favourites.length}</strong> favourites</span>
        </div>
      </div>

      <div className="grid auto-rows-[145px] grid-cols-2 gap-3 sm:auto-rows-[190px] sm:grid-cols-4 sm:gap-4">
        {moments.map((moment, index) => {
          const isSelected = selected.includes(moment.id);
          const isFavourite = favourites.includes(moment.id);
          return (
            <div key={moment.id} className={`group relative flex ${moment.shape} items-end overflow-hidden bg-gradient-to-br ${moment.tone} p-3 sm:p-5 ${isSelected ? "ring-2 ring-inset ring-[#d6bd8c]" : ""}`}>
              <div className="absolute inset-0 bg-[linear-gradient(145deg,transparent_15%,rgba(35,28,22,.48))] transition duration-500 group-hover:scale-105" />
              <span className="relative z-10 text-[10px] uppercase tracking-[.18em] text-white/90">{moment.label}</span>
              <span className="absolute right-4 top-4 font-serif text-2xl text-white/70">0{index + 1}</span>
              <div className="absolute left-3 right-3 top-3 z-20 flex items-center justify-between gap-2">
                <button type="button" onClick={() => toggle(moment.id)} aria-pressed={isSelected} className={`border px-3 py-2 text-[10px] uppercase tracking-wider backdrop-blur-sm ${isSelected ? "border-[#d6bd8c] bg-[#d6bd8c] text-[#30251f]" : "border-white/70 bg-black/25 text-white"}`}>
                  {isSelected ? "✓ Selected" : "Select"}
                </button>
                <button type="button" onClick={() => toggleFavourite(moment.id)} aria-label={isFavourite ? "Remove from favourites" : "Add to favourites"} aria-pressed={isFavourite} className={`flex h-9 w-9 items-center justify-center border text-lg backdrop-blur-sm ${isFavourite ? "border-[#d6bd8c] bg-[#d6bd8c] text-[#30251f]" : "border-white/70 bg-black/25 text-white"}`}>
                  {isFavourite ? "♥" : "♡"}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-6 flex flex-col gap-3 border border-[#ded6c9] bg-[#fbfaf7] p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="font-serif text-xl">{selected.length} photographs selected</p>
          <p className="mt-1 text-xs text-[#827c72]">Review your choices before submitting them to the studio.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => { setSelected([]); setNotice(""); }} disabled={!selected.length} className="border border-[#ded8ce] px-4 py-3 text-xs disabled:opacity-40">Clear selection</button>
          <button type="button" onClick={() => setNotice(selected.length ? "Your selection is ready. It has not been sent or saved yet; customer account and database integration will be added later." : "Please select at least one photograph.")} className="bg-[#30251f] px-5 py-3 text-xs uppercase tracking-[.12em] text-white">Submit selection</button>
        </div>
      </div>
      {notice && <p role="status" className="mt-3 border border-[#d8d0c4] bg-white p-3 text-xs leading-5 text-[#625b52]">{notice}</p>}
      <p className="mt-3 text-center text-[10px] leading-5 text-[#827c72]">Preview only: selections and favourites stay in this page session and are not saved to a customer account yet. Sample tiles are placeholders, not uploaded photographs.</p>
    </div>
  );
}
