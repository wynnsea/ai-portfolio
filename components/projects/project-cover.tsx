import Image from "next/image";
import type { Project } from "@/lib/projects";

/** Data minimal untuk membuat cover, dipakai oleh proyek maupun artikel blog. */
export type CoverSource = Pick<Project, "title" | "titleJp" | "kanji" | "tone" | "category" | "cover">;

// Posisi kanji berbeda-beda agar tiap cover terasa unik
const placements = [
  "-bottom-[12%] -right-[6%] text-[115cqmin]",
  "top-[4%] -left-[8%] text-[105cqmin]",
  "-bottom-[18%] left-[10%] text-[120cqmin]",
];

type ProjectCoverProps = {
  project: CoverSource;
  index: number;
  variant?: number;
  className?: string;
  sizes?: string;
  priority?: boolean;
  /** Foto ditampilkan hitam-putih (default). false = warna asli. */
  grayscale?: boolean;
};

/** Cover: foto jika `project.cover` diisi, jika tidak berupa kanji di atas peta laut (garis kontur kedalaman, `.sea-chart`). */
export function ProjectCover({ project, index, variant = index, className = "", sizes = "50vw", priority, grayscale = true }: ProjectCoverProps) {
  if (project.cover) {
    return (
      <div className={`relative overflow-hidden ${className}`}>
        <Image src={project.cover} alt={project.title} fill sizes={sizes} priority={priority} unoptimized={!project.cover.startsWith("/")} className={`object-cover ${grayscale ? "grayscale" : ""}`} />
      </div>
    );
  }

  const number = String(index + 1).padStart(2, "0");

  return (
    <div
      aria-hidden
      data-tone={project.tone}
      // Tiap cover mengambil bagian peta yang berbeda
      style={{ backgroundPosition: `${-index * 170}px ${-index * 90}px, 0 0` }}
      className={`sea-chart relative overflow-hidden text-foam [container-type:size] ${className}`}
    >
      <span className={`absolute select-none font-jp leading-none text-foam/90 [text-shadow:0_0_14cqmin_rgba(167,216,242,0.55)] ${placements[variant % placements.length]}`}>
        {project.kanji}
      </span>

      <span className="absolute right-[5cqmin] top-[5cqmin] z-10 rounded-full bg-abyss/45 px-[1.2cqmin] py-[2.6cqmin] font-jp text-[3.6cqmin] tracking-[0.3em] text-foam/75 [writing-mode:vertical-rl]">
        {project.titleJp}
      </span>

      <span className="air-bubble absolute left-[5cqmin] top-[5cqmin] z-10 grid size-[12cqmin] place-items-center text-[3.4cqmin] text-foam/85">
        {number}
      </span>

      <span className="absolute bottom-[5cqmin] left-[5cqmin] z-10 rounded-full bg-abyss/45 px-[2.8cqmin] py-[1.4cqmin] text-[3cqmin] uppercase tracking-[0.25em] text-foam/75">
        {project.category}
      </span>
    </div>
  );
}
