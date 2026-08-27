# ⚓ WOLFPACK COMMAND

> **WW2 Submarine Tactical Simulator** built with React 19, TypeScript, HTML5 Canvas, and a custom Entity-Component-System (ECS) game engine.

[![Vite](https://img.shields.io/badge/Vite-8.x-646CFF?style=flat-square&logo=vite&logoColor=white)](https://vitejs.dev/)
[![React](https://img.shields.io/badge/React-19.x-61DAFB?style=flat-square&logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-6.x-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg?style=flat-square)](LICENSE)

---

## 🌟 Overview

**WOLFPACK COMMAND** adalah game simulasi taktis kapal selam era Perang Dunia II dengan tampilan antarmuka monitor CRT radar retro hijau neon. Pemain mengendalikan kapal selam tempur melalui display sonar/radar taktis, mengelola ballast dan kedalaman, propulsi mesin diesel/listrik, cadangan oksigen dan baterai, serta meluncurkan serangan torpedo atau meriam dek untuk memburu konvoi musuh.

---

## 🕹️ Key Features

- ⚙️ **Custom ECS Game Engine**: Arsitektur modular ringan berbasis *Entity-Component-System* dengan *fixed timestep* (60 FPS GameLoop), *EventBus*, *StateManager*, *InputManager*, dan *Layered RenderPipeline*.
- 🚢 **4 Submarine Classes**: Masing-masing dengan karakteristik unik (kecepatan, kedalaman maksimum, kapasitas tabung torpedo, baterai, dan kru).
- 🎯 **6 Operational Scenarios**: Dari latihan navigasi dasar, penghindaran rintangan bawah laut, latihan sonar & torpedo, hingga penyerangan konvoi skala penuh bersama sekutu (*Wolfpack*).
- ⚔️ **Multi-Weapon Fire Control**:
  - **Torpedoes**: Peluncuran single, 3-fish fan spread, atau full salvo salvo (dilengkapi mekanisme *dud* dan torpedo akustik berpemandu).
  - **4" Deck Gun**: Meriam dek putar untuk pertempuran permukaan jarak dekat (&le;450m).
  - **Depth Charges**: Ranjau bom laut dalam dari kapal perusak musuh dengan visual gelombang kejut bawah air.
- 🌊 **Realistic Underwater Hazards & Physics**:
  - *Crush depth* dan kerusakan lambung akibat tekanan laut dalam.
  - Penipisan oksigen & sistem korban asfiksia awak kapal.
  - Pengurasan baterai saat menyelam & pengisian otomatis mesin diesel di permukaan (&le;5m).
  - Hambatan fisik & tabrakan dengan karang tajam (*reefs*) dan gunung es (*icebergs*).
- 🔊 **Procedural Web Audio SFX**: Efek suara terintegrasi (sonar ping, peluncuran torpedo, meriam dek, sirine alarm, derit lambung kapal/hull creak, dentuman ledakan) tanpa file audio eksternal.
- 📺 **CRT Retro Military Aesthetic**: Visual radar CRT, garis scanlines, kompas taktis, depth gauge bar, dan minimap teater operasi.
- 📱 **Mobile & Desktop Responsive**: Auto-scaling canvas untuk desktop widescreen dan overlay peringatan orientasi layar untuk perangkat mobile.

---

## 🛥️ Submarine Classes

| Kelas | Negara | Kecepatan (Sur/Sub) | Lambung | Tabung Bow | Torpedo | O₂ & Baterai | Karakteristik |
|-------|--------|---------------------|---------|------------|---------|--------------|---------------|
| **USS GATO** | 🇺🇸 US Navy | 20 / 9 kts | 100 HP | 6 | 24 | 8000L / 2000kW | Fleet submarine seimbang, kapasitas torpedo besar, selam dangkal. |
| **TYPE VIIC** | 🇩🇪 Kriegsmarine | 17 / 7 kts | 80 HP | 4 | 14 | 6000L / 1500kW | Lincah dan senyap, kemampuan selam sangat dalam, amunisi terbatas. |
| **TYPE XXI** | 🇩🇪 Kriegsmarine | 15 / 17 kts | 120 HP | 6 | 23 | 10000L / 4000kW | *Elektroboot* revolusioner, sangat cepat saat menyelam, dilengkapi snorkel. |
| **I-400 CLASS**| 🇯🇵 Imperial Navy| 18 / 6 kts | 150 HP | 8 | 20 | 12000L / 3000kW | Cruiser raksasa, daya tahan lambung tertinggi, lambat saat bermanuver. |

---

## 🗺️ Operational Scenarios

1. **Navigation Drill**: Latihan dasar kendali helm, telegraf kecepatan, dan manuver kedalaman menuju waypoint.
2. **Obstacle Course**: Menavigasi celah gugusan karang laut dalam dan gunung es menuju zona ekstraksi.
3. **Sonar Training**: Mendeteksi dan mengidentifikasi kontak kapal dagang & perusak menggunakan sonar aktif/pasif.
4. **Torpedo School**: Latihan membidik sasaran bergerak menggunakan torpedo single dan fan spread salvo.
5. **Convoy Intercept**: Memburu dan menenggelamkan konvoi kapal dagang bersenjata sebelum melarikan diri.
6. **Wolfpack Assault**: Misi tempur gabungan memimpin armada U-boat sekutu (*U-47*) menyerang konvoi bermuatan berat yang dikawal kapal destroyer.

---

## 🎮 Tactical Controls & Hotkeys

| Aksi | Keyboard | Kontrol UI / Touch |
|------|----------|-------------------|
| **Kemudi (Rudder)** | `A` (Port) / `D` (Starboard) | Tombol OSD Radar (◀ / ▶) |
| **Ballast / Kedalaman** | `W` (Naik) / `S` (Menyelam) | Tombol OSD Radar (▲ / ▼) / Panel Ballast |
| **Crash Dive** | `X` | Tombol `CRASH DIVE [X]` (120m) |
| **Telegraf Kecepatan** | `1` - `5` (Stop / Slow / Half / Full / Flank) | Tombol Propulsion Station |
| **Step Kecepatan** | `Q` (Turun) / `E` (Naik) / `SPACE` (Stop) | Tombol Propulsion Station |
| **Tembak Torpedo** | `F` (Single) / `Shift+F` (Spread) / `Ctrl+F` (Salvo) | Tombol Fire Control Station |
| **Meriam Dek (4")** | `T` (Surfaced &le;5m, Range &le;450m) | Tombol `FIRE 4" GUN [T]` |
| **Periskop** | `V` (Depth &le;15m, Siklus: Off / 1x / 3x) | Tombol Sensors Station |
| **Active Sonar Ping** | `P` (Reveal kontak, Biaya 50 kW) | Tombol `PING SONAR [P]` |
| **Komando Sekutu** | `R` (Siklus: Shadow / Attack / Disengage) | Tombol `WOLFPACK [R]` |
| **Pause / Menu** | `ESC` | Tombol Pause Overlay |

---

## 🏗️ Architecture & Project Structure

```text
submarine/
├── src/
│   ├── engine/                # Core ECS Engine
│   │   ├── AudioManager.ts    # Procedural Web Audio synthesizer
│   │   ├── Camera.ts          # 2D Camera transformation
│   │   ├── EntitySystem.ts    # Entity container & system dispatcher
│   │   ├── EventBus.ts        # Type-safe pub/sub event bus
│   │   ├── GameLoop.ts        # 60 FPS fixed-timestep loop
│   │   ├── InputManager.ts    # Discrete & continuous keybinding system
│   │   ├── PhysicsModule.ts   # Velocity scaling & world boundaries
│   │   ├── RenderPipeline.ts  # Layered 2D Canvas pipeline
│   │   ├── StateManager.ts    # Reactive state manager with log history
│   │   └── components/        # ECS Components (Position, Movement, Health, etc.)
│   ├── game/                  # Gameplay & Tactical Simulation
│   │   ├── GameConfig.ts      # Submarine classes, weapons & balance configs
│   │   ├── SubmarineGame.ts   # Central game facade & state orchestration
│   │   ├── behaviors/         # ECS Systems (Combat, Movement, Hazards, AI)
│   │   ├── entities/          # Entity factory functions (Player, Torpedo, etc.)
│   │   ├── renderers/         # Canvas render layers (Sonar, Silhouette, etc.)
│   │   └── scenarios/         # 6 operational mission definitions
│   └── components/            # React UI Screens
│       ├── Layout.tsx         # CRT scanline wrapper & rotation guard
│       ├── MenuScreen.tsx     # Mission briefing, submarine & crew setup
│       ├── GameplayScreen.tsx # Tactical console, radar canvas, minimap & logs
│       ├── TutorialScreen.tsx # Field operational manual & drill selector
│       ├── PauseScreen.tsx    # Keybindings reference & audio controls
│       ├── GameOverScreen.tsx # Sinking statistics & mission retry
│       └── VictoryScreen.tsx  # Tonnage report, hit rate & victory debrief
```

---

## 🚀 Getting Started

### Prasyarat
- [Node.js](https://nodejs.org/) (v18+) atau [Bun](https://bun.sh/)

### Instalasi & Menjalankan

1. **Clone repository:**
   ```bash
   git clone https://github.com/anggaalfiansah/wolfpack-command.git
   cd wolfpack-command
   ```

2. **Install dependencies:**
   ```bash
   npm install
   # atau
   bun install
   ```

3. **Jalankan local development server:**
   ```bash
   npm run dev
   # atau
   bun run dev
   ```
   Buka `http://localhost:5173` di browser Anda.

4. **Build untuk produksi:**
   ```bash
   npm run build
   ```

5. **Linting:**
   ```bash
   npm run lint
   ```

---

## 📜 License

Proyek ini dilisensikan di bawah [MIT License](LICENSE).
