import type { Metadata } from "next";
import Link from "next/link";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { privacyHtml } from "@/lib/legal";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: `Privacy Policy — ${site.name}`,
  description: `Privacy Policy for the ${site.name} app by ${site.studio}.`,
};

export default function PrivacyPage() {
  return (
    <>
      <Header />
      <main className="crt mx-auto w-full max-w-3xl flex-1 px-5 pb-20 pt-28">
        <Link href="/" className="font-display text-[11px] uppercase tracking-widest text-dim hover:text-cyan">
          ‹ Back to home
        </Link>
        <article className="legal mt-8 border-[3px] border-black bg-card p-6 shadow-[8px_8px_0_#000] sm:p-10" dangerouslySetInnerHTML={{ __html: privacyHtml }} />
      </main>
      <Footer />
    </>
  );
}
