/** Isi placeholder {nama} di teks terjemahan: fmt("Halo {name}", { name: "Wayan" }) */
export function fmt(text: string, vars: Record<string, string | number>): string {
  return text.replace(/\{(\w+)\}/g, (_, key: string) => (key in vars ? String(vars[key]) : `{${key}}`));
}

/**
 * Teks jumlah dengan bentuk tunggal/jamak, mis. fmtCount({ one: "{n} project", other: "{n} projects" }, 5).
 * Bahasa Indonesia & Jepang cukup mengisi kedua bentuk dengan teks yang sama.
 */
export function fmtCount(forms: { one: string; other: string }, n: number): string {
  return fmt(n === 1 ? forms.one : forms.other, { n });
}
