import type { Metadata } from "next";
import Link from "next/link";
import AiPhotoDiscovery from "./AiPhotoDiscovery";
import ClientPhotoSelection from "./ClientPhotoSelection";
import GalleryQrShare from "./GalleryQrShare";
import EventGallery from "./EventGallery";

type GalleryPageProps = {
  params: Promise<{ slug: string }>;
};

export const metadata: Metadata = {
  title: "Private Client Gallery | Chirag Photography",
  description: "A private gallery preview by Chirag Photography.",
  robots: { index: false, follow: false },
};

export default async function CustomerGalleryPage({ params }: GalleryPageProps) {
  const { slug } = await params;
  if (slug !== "demo") return <EventGallery slug={slug} />;
  const demoTitle = slug === "demo" ? "Ananya & Rahul" : "Your special moments";
  const isDemo = slug === "demo";

  return (
    <main className="min-h-screen bg-[#f7f4ed] text-[#30251f]">
      <header className="border-b border-[#e5ded2] bg-[#fbfaf7]">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5 sm:px-8">
          <Link href="/" className="font-serif text-xl tracking-[.12em]">CHIRAG PHOTOGRAPHY</Link>
          <span className="text-[9px] uppercase tracking-[.22em] text-[#9a8058]">Private client gallery</span>
        </div>
      </header>

      <section className="relative overflow-hidden bg-[#211c19] px-5 py-24 text-center text-white sm:py-32">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-[#806747]/35 via-[#30251f] to-[#211c19]" />
        <div className="relative mx-auto max-w-3xl">
          <p className="text-[10px] uppercase tracking-[.35em] text-[#d6bd8c]">A story captured with care</p>
          <div className="mx-auto my-6 h-px w-16 bg-[#b99a62]" />
          <h1 className="font-serif text-5xl leading-tight sm:text-7xl">{demoTitle}</h1>
          <p className="mt-6 text-sm tracking-wide text-[#e2d9ce]">A collection of moments, beautifully remembered.</p>
          <p className="mt-8 text-xs text-[#d2c7b8]">Wedding celebration · Bengaluru</p>
        </div>
      </section>

      <AiPhotoDiscovery />

      <section className="mx-auto max-w-6xl px-5 py-12 sm:px-8 sm:py-16">
        <div className="mb-10 flex flex-col gap-4 text-center sm:mb-12">
          <p className="text-[10px] uppercase tracking-[.25em] text-[#9a8058]">The collection</p>
          <h2 className="font-serif text-4xl">Beautiful moments</h2>
          <p className="mx-auto max-w-xl text-sm leading-6 text-[#827c72]">Every photograph holds a memory. Explore the highlights from your celebration below.</p>
        </div>

        <ClientPhotoSelection />

        <GalleryQrShare />

        <div className="mt-12 flex flex-col items-center border-y border-[#ded6c9] py-8 text-center">
          <p className="font-serif text-2xl">Thank you for being part of our story.</p>
          <p className="mt-3 text-[10px] uppercase tracking-[.2em] text-[#9a8058]">Chirag Photography · Bengaluru</p>
        </div>

        {isDemo && (
          <p className="mx-auto mt-8 max-w-2xl border border-dashed border-[#cfc4b2] bg-white/70 p-4 text-center text-xs leading-5 text-[#827c72]">
            This is a design demonstration only. The gallery currently uses sample placeholders. Customer verification, password protection, real photo/video uploads and downloads are not active yet.
          </p>
        )}
      </section>

      <footer className="bg-[#211c19] px-5 py-8 text-center text-[10px] uppercase tracking-[.2em] text-[#d2c7b8]">
        © {new Date().getFullYear()} Chirag Photography
      </footer>
    </main>
  );
}
