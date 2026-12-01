# Bikin Game

Editor game platformer berbasis web untuk orang awam: pilih "mau apa", bukan menyusun logic.

- **Stack:** Vite + React + TypeScript, Phaser 4 untuk game.
- **Data game** = JSON (`src/data/schema.ts`). Editor menulis JSON, engine (`src/engine/engine.ts`) hanya membacanya.
- **Editor:** `src/editor/` (palet, kanvas grid, panel "Mau diapain?", riwayat undo/redo).
- **Template awal:** `src/data/template.ts`.
- **Gambar:** buatan sendiri dengan Canvas 2D (`src/art/art.ts`), dipakai engine dan editor.

## Jalankan

```bash
npm install
npm run dev
```

Setiap push ke `main` otomatis terbit ke GitHub Pages.
