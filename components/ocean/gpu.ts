/*
 * Kartu grafis mengerjakan antreannya sendiri. Memanggil WebGL selagi antreannya penuh (menyiapkan shader, mengirim bentuk)
 * membekukan seluruh halaman sampai selesai, bisa lebih dari satu detik. Persiapan yang berat menunggu lewat fungsi di sini,
 * jadi halaman tetap bisa bergerak.
 */

export const wait = (ms = 0) => new Promise<void>((done) => setTimeout(done, ms));

/**
 * Menunggu kartu grafis senggang tanpa menahan halaman (paling lama 1,5 detik). Halamannya sendiri juga memakai kartu
 * grafis untuk menggambar teks & gambar, jadi pertanyaannya diulang sampai dijawab cepat.
 */
export async function gpuIdle(gl: WebGL2RenderingContext) {
  const limit = performance.now() + 1500;
  let quick = false;
  while (!quick && performance.now() < limit && !gl.isContextLost()) {
    const asked = performance.now();
    const fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    if (!fence) return wait();
    do await wait(4);
    while (gl.getSyncParameter(fence, gl.SYNC_STATUS) !== gl.SIGNALED && performance.now() < limit && !gl.isContextLost());
    gl.deleteSync(fence);
    quick = performance.now() - asked < 20;
  }
}

let settle!: (live: boolean) => void;
/** Selesai saat laut 3D siap tampil (true), atau tidak bisa dipakai di perangkat ini (false). Kanvas WebGL lain menunggu di sini */
export const seaReady = new Promise<boolean>((resolve) => (settle = resolve));
export const markSeaReady = (live: boolean) => settle(live);
