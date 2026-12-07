import { defineConfig } from 'vite';

// Yerel veritabanı (SQLite WASM, SAH havuzu) özel başlık gerektirmez (TK1).
// Google projesinde izin verilen adres http://localhost:5173 olduğu için uygulama 5173'te çalışır (TK3).
export default defineConfig({
  server: { port: 5173, strictPort: true },
  preview: { port: 5173, strictPort: true },
  optimizeDeps: { exclude: ['@sqlite.org/sqlite-wasm'] },
  worker: { format: 'es' },
  build: { target: 'es2022' },
  // Derleme numarası (K47) sayfaya gizli bir etiketle yazılır: kurulu programın hangi derleme olduğu yerel adresten
  // (localhost:41730) okunarak denetlenebilsin. GitHub `main` derlemesi verir; yoksa etiket boştur.
  plugins: [{ name: 'derleme-numarasi', transformIndexHtml: (h: string) => h.replace('</head>', `<meta name="derleme" content="${(process.env.DUNYA_DERLEME ?? '').replace(/\D/g, '')}">\n</head>`) }],
  // Bütün sınamalar aynı anda koşarken yavaş bir Windows makinesinde 5 sn'lik varsayılan süre yetmeyebiliyor.
  test: { environment: 'node', setupFiles: ['test/hazirlik.ts'], include: ['test/**/*.test.ts'], testTimeout: 30_000 },
} as never);
