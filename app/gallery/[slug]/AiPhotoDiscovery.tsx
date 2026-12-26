"use client";

import { useEffect, useRef, useState } from "react";

export default function AiPhotoDiscovery({ onMatch, privacyUrl }: { onMatch?: (selfie: string) => Promise<number>; privacyUrl?: string }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [photoName, setPhotoName] = useState("");
  const [photoPreview, setPhotoPreview] = useState("");
  const [consent, setConsent] = useState(false);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [opening, setOpening] = useState(false);
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => { alive.current = false; };
  }, []);
  useEffect(() => {
    if (cameraOpen && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
      void videoRef.current.play().catch(() => setNotice("Camera preview could not start. Try choosing a photo instead."));
    }
  }, [cameraOpen]);

  useEffect(() => {
    return () => {
      streamRef.current?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  const openCamera = async () => {
    setNotice("");
    if (!navigator.mediaDevices?.getUserMedia) {
      setNotice("Camera access is unavailable in this browser. Please use Choose a photo instead.");
      return;
    }
    setOpening(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user" },
        audio: false,
      });
      if (!alive.current) { stream.getTracks().forEach(track => track.stop()); return; }
      streamRef.current?.getTracks().forEach(track => track.stop());
      streamRef.current = stream;
      setCameraOpen(true);
    } catch {
      setNotice("Camera permission was blocked or no camera was found. Allow camera access in your browser settings, then try again.");
    } finally { setOpening(false); }
  };

  const closeCamera = () => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    setCameraOpen(false);
  };

  const capturePhoto = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight) {
      setNotice("Camera is still starting. Please wait a moment and try again.");
      return;
    }
    const canvas = document.createElement("canvas");
    const scale = Math.min(1, 800 / Math.max(video.videoWidth, video.videoHeight));
    canvas.width = Math.max(1, Math.round(video.videoWidth * scale));
    canvas.height = Math.max(1, Math.round(video.videoHeight * scale));
    const context = canvas.getContext("2d");
    if (!context) {
      setNotice("Could not capture the photo. Please try uploading an image instead.");
      return;
    }
    context.translate(canvas.width, 0);
    context.scale(-1, 1);
    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    const image = canvas.toDataURL("image/jpeg", 0.9);
    setPhotoPreview(image);
    setPhotoName("Camera selfie.jpg");
    closeCamera();
    setNotice("Photo captured on this device. It has not been uploaded.");
  };

  return (
    <section className="mx-auto my-12 max-w-4xl border border-[#d8d0c4] bg-white p-6 shadow-sm sm:p-9">
      <div className="text-center">
        <p className="text-[10px] uppercase tracking-[.25em] text-[#9a8058]">A smarter way to find your memories</p>
        <h2 className="mt-3 font-serif text-3xl sm:text-4xl">Find My Photos</h2>
        <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-[#827c72]">Take a selfie with your camera or choose an existing photo to find photographs of you across this event gallery.</p>
      </div>

      <div className="mx-auto mt-7 max-w-xl space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <button type="button" onClick={openCamera} disabled={opening || cameraOpen || busy} className="bg-[#30251f] px-5 py-3 text-xs uppercase tracking-[.12em] text-white">Open camera</button>
          <label className="cursor-pointer border border-[#ded8ce] bg-[#fbfaf7] px-5 py-3 text-center text-xs uppercase tracking-[.12em] text-[#30251f]">
            Choose a photo
            <input
              className="sr-only"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={async (event) => {
                const file = event.target.files?.[0];
                if (!file) return;
                if (file.size > 20 * 1024 * 1024) { setNotice("Choose a photo under 20 MB."); return; }
                const url = URL.createObjectURL(file);
                try {
                  const img = new Image(); img.src = url; await img.decode();
                  const scale = Math.min(1, 800 / Math.max(img.width, img.height));
                  const canvas = document.createElement("canvas"); canvas.width = Math.max(1, Math.round(img.width * scale)); canvas.height = Math.max(1, Math.round(img.height * scale));
                  const ctx = canvas.getContext("2d"); if (!ctx) throw new Error();
                  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
                  setPhotoName(file.name); setPhotoPreview(canvas.toDataURL("image/jpeg", 0.85));
                  setNotice("Photo selected on this device. It has not been uploaded.");
                } catch { setNotice("Could not read that image. Choose a different photo."); } finally { URL.revokeObjectURL(url); }
              }}
            />
          </label>
        </div>

        {cameraOpen && (
          <div className="space-y-3 border border-[#ded8ce] bg-[#211c19] p-3">
            <video ref={videoRef} autoPlay playsInline muted className="max-h-[420px] w-full bg-black object-contain" />
            <div className="flex gap-2">
              <button type="button" onClick={capturePhoto} className="flex-1 bg-[#d6bd8c] px-4 py-3 text-xs font-semibold text-[#30251f]">Take photo</button>
              <button type="button" onClick={closeCamera} className="border border-white/40 px-4 py-3 text-xs text-white">Cancel</button>
            </div>
          </div>
        )}

        {photoPreview && (
          <div className="border border-[#ded8ce] bg-[#fbfaf7] p-3">
            <img src={photoPreview} alt="Selected selfie preview" className="mx-auto max-h-72 max-w-full object-contain" />
            <div className="mt-2 flex items-center justify-between gap-3">
              <span className="truncate text-xs text-[#8b7658]">{photoName}</span>
              <button type="button" onClick={() => { setPhotoPreview(""); setPhotoName(""); }} className="shrink-0 text-xs text-red-700">Remove photo</button>
            </div>
          </div>
        )}

        <label className="flex items-start gap-3 text-xs leading-5 text-[#625b52]">
          <input className="mt-1" type="checkbox" checked={consent} onChange={(event) => setConsent(event.target.checked)} />
          <span>I consent to using my own selfie for face matching within this event. {onMatch && privacyUrl && <>The selfie and event previews are sent to the studio's matching provider. Read the <a className="underline" href={privacyUrl} target="_blank" rel="noreferrer">provider privacy policy</a>.</>}</span>
        </label>

        <button
          type="button"
          disabled={!photoPreview || !consent || busy}
          onClick={async () => {
            if (!onMatch) { setNotice("Your selfie is ready, but AI matching is not connected yet. Nothing has been uploaded or processed."); return; }
            setBusy(true); setNotice("Searching this event…");
            try { const count = await onMatch(photoPreview); setNotice(count + " possible matches. Review the photographs below."); setPhotoPreview(""); setPhotoName(""); setConsent(false); }
            catch (error) { setNotice(error instanceof Error ? error.message : "Matching is unavailable."); }
            finally { setBusy(false); }
          }}
          className="w-full bg-[#30251f] px-5 py-3 text-xs uppercase tracking-[.16em] text-white disabled:cursor-not-allowed disabled:opacity-40"
        >
          Find my photos
        </button>
        {notice && <p role="status" className="border border-[#d8d0c4] bg-[#f7f4ed] p-3 text-center text-xs text-[#625b52]">{notice}</p>}
        <p className="text-center text-[10px] leading-5 text-[#827c72]">{onMatch ? "Your selfie is sent only when you consent and start matching. The studio must configure an approved matching provider; the app does not save selfies." : "Camera capture and local preview are active. AI face matching is not connected; your selfie is not uploaded or stored."}</p>
      </div>
    </section>
  );
}
