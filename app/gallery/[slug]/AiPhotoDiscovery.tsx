"use client";

import { useEffect, useRef, useState } from "react";

export default function AiPhotoDiscovery() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [photoName, setPhotoName] = useState("");
  const [photoPreview, setPhotoPreview] = useState("");
  const [consent, setConsent] = useState(false);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [notice, setNotice] = useState("");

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
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user" },
        audio: false,
      });
      streamRef.current = stream;
      setCameraOpen(true);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
    } catch {
      setNotice("Camera permission was blocked or no camera was found. Allow camera access in your browser settings, then try again.");
    }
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
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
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
          <button type="button" onClick={openCamera} className="bg-[#30251f] px-5 py-3 text-xs uppercase tracking-[.12em] text-white">Open camera</button>
          <label className="cursor-pointer border border-[#ded8ce] bg-[#fbfaf7] px-5 py-3 text-center text-xs uppercase tracking-[.12em] text-[#30251f]">
            Choose a photo
            <input
              className="sr-only"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (!file) return;
                setPhotoName(file.name);
                setPhotoPreview(URL.createObjectURL(file));
                setNotice("Photo selected on this device. It has not been uploaded.");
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
          <span>I agree to use this selfie for face matching within this event gallery. I understand it should be processed securely and deleted according to the gallery's privacy policy.</span>
        </label>

        <button
          type="button"
          disabled={!photoPreview || !consent}
          onClick={() => setNotice("Your selfie is ready, but AI matching is not connected yet. Nothing has been uploaded or processed.")}
          className="w-full bg-[#30251f] px-5 py-3 text-xs uppercase tracking-[.16em] text-white disabled:cursor-not-allowed disabled:opacity-40"
        >
          Find my photos
        </button>
        {notice && <p role="status" className="border border-[#d8d0c4] bg-[#f7f4ed] p-3 text-center text-xs text-[#625b52]">{notice}</p>}
        <p className="text-center text-[10px] leading-5 text-[#827c72]">Camera capture and local preview are active. AI face matching is not connected; your selfie is not uploaded or stored.</p>
      </div>
    </section>
  );
}
