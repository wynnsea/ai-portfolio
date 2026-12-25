import * as THREE from "three";

/**
 * Gambar dari public/ sebagai tekstur. Dibuka di luar utas utama (createImageBitmap), jadi halaman tidak tersendat. Baris
 * pertama gambarnya ada di v = 0, kebalikan dari kebiasaan three.js: membaliknya saat dibuka tidak didukung semua browser.
 */
export async function loadTexture(url: string) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url}: ${res.status}`);
  const image = await createImageBitmap(await res.blob(), { premultiplyAlpha: "none", colorSpaceConversion: "none" });
  const tex = new THREE.Texture(image);
  tex.flipY = false;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}
