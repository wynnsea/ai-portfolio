import Image from "next/image";
import { ecosystem, type EcosystemProduct } from "@/lib/ecosystem";
import { Parallax } from "@/components/motion/parallax";
import { Reveal } from "@/components/motion/reveal";
import { EcosystemHeader } from "@/components/section-headers";
import { Bubbles, Caustics, TiltCard } from "@/components/ocean/sea-fx";
import { Surface } from "@/components/ocean/surface";
import { fmt, getDictionary, type Dictionary, type Locale } from "@/lib/i18n";

type EcoText = Dictionary["ecosystem"];

function StatusChip({ status, t }: { status: EcosystemProduct["status"]; t: EcoText }) {
  const tone =
    status === "Live"
      ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
      : status === "Open source"
        ? "bg-white text-primary ring-line"
        : "bg-primary text-white ring-primary";
  return (
    <span className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 font-sans text-[11px] font-medium ring-1 ${tone}`}>
      {status === "Live" && <span aria-hidden className="size-1.5 rounded-full bg-emerald-500" />}
      {status === "Live" ? t.status.live : status === "Open source" ? t.status.openSource : t.status.here}
    </span>
  );
}

/** Screenshot dalam bingkai jendela browser */
function BrowserShot({ product, t }: { product: EcosystemProduct; t: EcoText }) {
  return (
    <TiltCard max={6} className="rounded-[2rem]">
    <div className="sea-glass overflow-hidden rounded-[2rem] p-2 md:p-2.5">
      <div className="flex items-center gap-1.5 px-4 pb-2.5 pt-1.5">
        <span className="size-2 rounded-full bg-accent/70" />
        <span className="size-2 rounded-full bg-foam/25" />
        <span className="size-2 rounded-full bg-foam/25" />
        <span className="ml-3 truncate font-sans text-[11px] text-secondary">{product.domain}</span>
      </div>
      <div className="relative aspect-[16/10] overflow-hidden rounded-[1.5rem]">
        <Image
          src={product.image}
          alt={fmt(t.shotAlt, { name: product.name })}
          fill
          sizes="(min-width: 1024px) 680px, 92vw"
          className="object-cover object-top transition-transform duration-[1400ms] ease-expo group-hover:scale-[1.04]"
        />
        {/* Tidak tampil saat diam: di screenshot yang gelap jaring cahayanya menutupi isi aplikasinya */}
        <Caustics className="opacity-0 transition-opacity duration-700 [--flow:paused] group-hover:opacity-20 group-hover:[--flow:running]" />
      </div>
    </div>
    </TiltCard>
  );
}

/**
 * Satu produk = satu baris pameran: screenshot besar di satu sisi, cerita di sisi lain,
 * bergantian kiri-kanan. Bukan grid kartu (bento), supaya tiap produk dapat ruang sendiri.
 */
function ProductRow({ product, index, t }: { product: EcosystemProduct; index: number; t: EcoText }) {
  const flip = index % 2 === 1;
  const external = !!product.href;
  const visual = <BrowserShot product={product} t={t} />;

  const content = (
    <>
      <Surface from={flip ? 1 : -1} className={`lg:col-span-7 ${flip ? "lg:order-2" : ""}`}>
        <div className="sea-float" style={{ animationDelay: `${-index * 1.7}s`, animationDuration: "8s" }}>
          {visual}
        </div>
      </Surface>
      <div className={`relative lg:col-span-5 ${flip ? "lg:order-1 lg:pr-6" : "lg:pl-6"}`}>
        {/* Pelampung: kanji produk mengapung di atas teks */}
        <span aria-hidden className="sea-float pointer-events-none absolute -top-8 right-0 select-none md:-top-10" style={{ animationDelay: `${-index * 2.1}s` }}>
          <span className="grid size-20 place-items-center rounded-full bg-[radial-gradient(circle_at_35%_28%,rgb(167_216_242/0.35),rgb(8_24_38/0.6)_65%)] font-jp text-4xl text-foam ring-1 ring-foam/20 md:size-24 md:text-5xl">
            {product.kanji}
          </span>
        </span>
        <div className="relative flex items-center gap-3">
          <span className="font-sans text-xs tabular-nums text-secondary">{String(index + 1).padStart(2, "0")}</span>
          <span aria-hidden className="h-px w-8 bg-primary/30" />
          <StatusChip status={product.status} t={t} />
        </div>
        <h3 className="relative mt-5 text-3xl font-light tracking-[-0.03em] md:text-5xl">{product.name}</h3>
        <p className="relative mt-2 font-sans text-xs text-secondary">{product.domain}</p>
        <p className="relative mt-6 max-w-md text-sm leading-relaxed text-secondary md:text-base">{product.summary}</p>
        <ul className="relative mt-6 flex flex-wrap gap-1.5">
          {product.tags.map((tag) => (
            <li key={tag} className="rounded-full bg-white px-3 py-1 font-sans text-[11px] text-primary ring-1 ring-line">
              {tag}
            </li>
          ))}
        </ul>
        {product.cta && (
          <span className="relative mt-8 inline-flex items-center gap-2 border-b border-primary pb-0.5 font-sans text-sm font-medium">
            {product.cta}
            <span aria-hidden className="transition-transform duration-500 ease-expo group-hover:-translate-y-0.5 group-hover:translate-x-1">
              ↗
            </span>
          </span>
        )}
      </div>
    </>
  );

  // Baris pertama tanpa garis atas: header section sudah punya garis bawah sendiri
  const rowClass = `group grid items-center gap-10 py-16 md:py-24 lg:grid-cols-12 lg:gap-14 ${index ? "" : "pt-0 md:pt-0"}`;
  return (
    <Reveal>
      {external ? (
        <a
          href={product.href}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={fmt(t.openAria, { name: product.name, cta: product.cta ?? t.open })}
          className={rowClass}
        >
          {content}
        </a>
      ) : (
        <div className={rowClass}>{content}</div>
      )}
    </Reveal>
  );
}

export function EcosystemSection({ lang = "id" }: { lang?: Locale } = {}) {
  const t = getDictionary(lang).ecosystem;
  // Teks produk (ringkasan, tag, tombol) diambil dari kamus sesuai bahasa
  const products = ecosystem.map((p) => {
    const tr = t.products[p.id as keyof EcoText["products"]];
    return tr ? { ...p, summary: tr.summary, tags: [...tr.tags], cta: tr.cta || undefined } : p;
  });
  return (
    <section id="ecosystem" className="sea-ink relative overflow-hidden py-28 md:py-40">
      <Bubbles count={6} height="120vh" />
      {/* Kanji 海 ("laut") di latar belakang */}
      <Parallax
        offset={200}
        className="text-outline pointer-events-none absolute -right-[4vw] top-[4%] select-none font-jp text-[44vw] leading-none md:text-[30vw]"
      >
        <span aria-hidden>海</span>
      </Parallax>

      <div className="relative mx-auto max-w-7xl px-6 lg:pl-24">
        <EcosystemHeader
          label={t.label}
          title={t.title}
          count={ecosystem.length}
          description={t.description}
          satellites={ecosystem.map((p) => p.kanji)}
        />

        <div className="mt-16 md:mt-24">
          {products.map((product, i) => (
            <ProductRow key={product.id} product={product} index={i} t={t} />
          ))}
        </div>
      </div>
    </section>
  );
}
