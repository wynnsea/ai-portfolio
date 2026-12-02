/** Isi placeholder {nama} di teks terjemahan: fmt("Halo {name}", { name: "Wayan" }) */
export function fmt(text: string, vars: Record<string, string | number>): string {
  return text.replace(/\{(\w+)\}/g, (_, key: string) => (key in vars ? String(vars[key]) : `{${key}}`));
}
