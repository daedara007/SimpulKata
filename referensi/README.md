# 📁 Direktori `referensi/` — Dokumentasi & Artefak IPPL SimpulKata (`v1.1.0`)

Direktori ini menyimpan seluruh dokumen spesifikasi formal, diagram arsitektur/UML, laporan pengujian, serta aset pendukung mata kuliah **Implementasi dan Pengujian Perangkat Lunak (IPPL)**.

## Struktur Berkas

### 1. Dokumen Formal Akademik (`docs/`)
- [`docs/IPPL SRS_11241040.docx`](docs/IPPL%20SRS_11241040.docx) — Dokumen Word *Software Requirements Specification* (`UC-01` s/d `UC-21`, `NFR-01` s/d `NFR-09`).
- [`docs/IPPL SDD_11241040.docx`](docs/IPPL%20SDD_11241040.docx) — Dokumen Word *Software Design Document* (`v1.2`, arsitektur, diagram, & desain pengujian).
- [`docs/Laporan Pengujian SimpulKata_11241040.docx`](docs/Laporan%20Pengujian%20SimpulKata_11241040.docx) — Laporan akhir pengujian Black-Box (**59** skenario), White-Box (**67** kasus uji), V8 coverage, dan galeri screenshot aktual.
- [`docs/Test Case Simpulkata.xlsx`](docs/Test%20Case%20Simpulkata.xlsx) — Workbook Excel kasus uji Black-Box (`59` skenario + screenshot tertanam) & White-Box (`67` kasus uji).

### 2. Spesifikasi Markdown & Catatan Kerja
- [`SRS.md`](SRS.md) — Versi Markdown *Software Requirements Specification* (`UC-01` s/d `UC-21`).
- [`SDD.md`](SDD.md) — Versi Markdown *Software Design Description*.

### 3. Diagram Desain & Arsitektur
- [`dfd/`](dfd/) — Berkas sumber Draw.io [`IPPL DFD.drawio`](dfd/IPPL%20DFD.drawio) dan 6 gambar PNG 2x DPI (**DFD Level 0**, **DFD Level 1**, serta **DFD Level 2** untuk Proses `1.0`–`4.0`).
- [`Sequence/`](Sequence/) — 21 diagram sekuens PlantUML (`SD-01` s/d `SD-21`).
- [`activity/IPPL Activity Diagram.drawio`](activity/IPPL%20Activity%20Diagram.drawio) — Berkas sumber Draw.io untuk seluruh Activity Diagram.
- [`erd.puml`](erd.puml) — Diagram Relasi Entitas (*Entity Relationship Diagram*) PostgreSQL.
- [`architecture.puml`](architecture.puml) & [`architecture.png`](architecture.png) — Diagram arsitektur sistem (`Vue 3`, `Fastify 5`, `PostgreSQL 15`, `Cloudflare Tunnel`).

### 4. Pengujian & Koleksi API
- [`TESTING_BLACKBOX.md`](TESTING_BLACKBOX.md) & [`TESTING_BLACKBOX.csv`](TESTING_BLACKBOX.csv) — Dokumentasi & rekap CSV **59** kasus uji Black-Box (`55` skenario otomatis Puppeteer + `4` API/Unit).
- [`TESTING_WHITEBOX.md`](TESTING_WHITEBOX.md) & [`TESTING_WHITEBOX_OUTPUT.md`](TESTING_WHITEBOX_OUTPUT.md) — Analisis *Control Flow Graph*, *Cyclomatic Complexity*, & output verbatim Vitest V8 Coverage (**8 suite / 67 test**).
- [`screenshots/`](screenshots/) — **47 tangkapan layar PNG aktual** hasil eksekusi Puppeteer (`scripts/blackbox/run-blackbox.mjs`).
- [`SimpulKata.postman_collection.json`](SimpulKata.postman_collection.json) — Koleksi endpoint REST API untuk pengujian manual di Postman.
- [`Logo SimpulKata.jpg`](Logo%20SimpulKata.jpg) — Aset logo resolusi tinggi SimpulKata.
