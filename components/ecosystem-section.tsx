import Image from "next/image";
import { ecosystem, type EcosystemProduct } from "@/lib/ecosystem";
import { Parallax } from "@/components/motion/parallax";
import { Reveal } from "@/components/motion/reveal";
import { Wave } from "@/components/wave";
import { EcosystemHeader } from "@/components/section-headers";
import { fmt, getDictionary, type Dictionary, type Locale } from "@/lib/i18n";

type EcoText = Dictionary["ecosystem"];

// Susunan kartu di desktop (12 kolom): produk utama lebih lebar, sisanya bergantian
const spans: Record<string, string> = {
  shop: "lg:col-span-7",
  synseafy: "lg:col-span-5",
  photobooth: "lg:col-span-5",
  portfolio: "lg:col-span-7",
};

function StatusChip({ status, t }: { status: EcosystemProduct["status"]; t: EcoText }) {
  const tone =
    status === "Live"
      ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
      : status === "Open source"
        ? "bg-white text-primary ring-line"
        : "bg-primary text-white ring-primary";
  return (
    <span className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-medium ring-1 ${tone}`}>
      {status === "Live" && <span aria-hidden className="size-1.5 rounded-full bg-emerald-500" />}
      {status === "Live" ? t.status.live : status === "Open source" ? t.status.openSource : t.status.here}
    </span>
  );
}

/** Screenshot dalam bingkai jendela browser */
function BrowserShot({ product, t }: { product: EcosystemProduct; t: EcoText }) {
  return (
    <div className="overflow-hidden rounded-xl bg-white ring-1 ring-line">
      <div className="flex items-center gap-1.5 border-b border-line px-3 py-2">
        <span className="size-2 rounded-full bg-line" />
        <span className="size-2 rounded-full bg-line" />
        <span className="size-2 rounded-full bg-line" />
        <span className="ml-2 truncate text-[11px] text-secondary">{product.domain}</span>
      </div>
      <div className="relative aspect-[16/10] overflow-hidden">
        <Image
          src={product.image!}
          alt={fmt(t.shotAlt, { name: product.name })}
          fill
          sizes="(min-width: 1024px) 50vw, 90vw"
          className="object-cover object-top transition-transform duration-[1200ms] ease-expo group-hover:scale-[1.03]"
        />
      </div>
    </div>
  );
}

function ProductCard({ product, index, t }: { product: EcosystemProduct; index: number; t: EcoText }) {
  const isHere = !product.href;
  const body = (
    <>
      {/* Kanji besar samar di pojok kartu */}
      <span
        aria-hidden
        className="pointer-events-none absolute -right-2 -top-6 select-none font-jp text-[7rem] leading-none text-primary/[0.05] md:text-[9rem]"
      >
        {product.kanji}
      </span>

      <div className="relative flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-xs text-secondary">{String(index + 1).padStart(2, "0")}</p>
          <h3 className="mt-2 text-2xl font-light tracking-[-0.03em] md:text-3xl">{product.name}</h3>
          <p className="mt-1 truncate text-xs text-secondary">{product.domain}</p>
        </div>
        <StatusChip status={product.status} t={t} />
      </div>

      {product.image ? (
        <div className="relative mt-6">
          <BrowserShot product={product} t={t} />
        </div>
      ) : null}

      <p className="relative mt-6 max-w-xl text-sm leading-relaxed text-secondary">{product.summary}</p>

      <div className="relative mt-6 flex flex-wrap items-center justify-between gap-4">
        <ul className="flex flex-wrap gap-1.5">
          {product.tags.map((tag) => (
            <li key={tag} className="rounded-full bg-tertiary px-2.5 py-1 text-[11px] text-primary">
              {tag}
            </li>
          ))}
        </ul>
        {product.cta && (
          <span className="inline-flex items-center gap-2 border-b border-primary pb-0.5 text-sm font-medium">
            {product.cta}
            <span aria-hidden className="transition-transform duration-500 ease-expo group-hover:translate-x-1">
              ↗
            </span>
          </span>
        )}
      </div>
    </>
  );

  const cardClass = `group relative block h-full overflow-hidden rounded-3xl bg-white p-6 ring-1 ring-line transition-shadow duration-500 md:p-8 ${
    isHere ? "" : "hover:shadow-[0_24px_60px_-30px_rgba(42,86,119,0.45)]"
  }`;

  return (
    <Reveal delay={0.05 * index} className={`${spans[product.id] ?? "lg:col-span-6"}`}>
      {isHere ? (
        <div className={cardClass}>{body}</div>
      ) : (
        <a href={product.href} target="_blank" rel="noopener noreferrer" className={cardClass} aria-label={fmt(t.openAria, { name: product.name, cta: product.cta ?? t.open })}>
          {body}
        </a>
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
    <section id="ecosystem" className="relative overflow-hidden bg-tertiary py-28 md:py-40">
      <Wave from="white" />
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
          center="港"
          satellites={ecosystem.filter((p) => p.id !== "portfolio").map((p) => p.kanji)}
        />

        <div className="mt-16 grid grid-cols-1 gap-5 md:mt-24 lg:grid-cols-12">
          {products.map((product, i) => (
            <ProductCard key={product.id} product={product} index={i} t={t} />
          ))}
        </div>
      </div>
    </section>
  );
}
