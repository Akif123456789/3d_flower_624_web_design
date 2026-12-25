# Animations Used in Stardust Lily (3D Three.js Edition)

This folder lists every animation implemented in the application and where it lives in the codebase.

## Featured Interactive Animations

| Animation Name | Description | Source Files |
| --- | --- | --- |
| **Flip Animation** | Smooth WebGL 3D Y-axis flip when switching flowers via Next, Previous, Shuffle, or Flower Garden. | `src/components/LilyCanvas.tsx` |
| **3D Parallax** | Depth-separated tilt and counter-moving aurora responding to pointer hover, touch drag, and phone tilt. | `src/components/LilyCanvas.tsx` |
| **3D Rotation** | Continuous graceful 3D orbital sway plus interactive drag-to-turn inspection around the 3D petals. | `src/components/LilyCanvas.tsx` |
| **Aurora Gradient** | Slow-drifting celestial aurora backdrop harmonized with each selected flower's palette. | `src/index.css`, `src/App.tsx` |

## 3D Botanical & UI Animations

- **3D Petal Unfurling (Hold-to-Bloom)** — Pivoting curved 3D petals physically open and close with your breath (`src/utils/flower3d.ts`, `src/components/LilyCanvas.tsx`).
- **Stamen Filament & Anther Sway** — Arched 3D filaments gently breathe and sway (`src/utils/flower3d.ts`, `src/components/LilyCanvas.tsx`).
- **Interior Heart Light Pulse** — Dynamic point lights inside each flower brighten at full bloom (`src/utils/flower3d.ts`, `src/components/LilyCanvas.tsx`).
- **3D Halo Ring Expansion & Rotation** — Luminous torus ring gently rotating and scaling around the stems (`src/utils/flower3d.ts`, `src/components/LilyCanvas.tsx`).
- **Orbiting 3D Stardust Cloud** — 3D sprite particles drifting around the flower (`src/utils/flower3d.ts`, `src/components/LilyCanvas.tsx`).
- **Phase Progress Sweep** — Smooth `scaleX` progress bar in the bottom dock (`src/App.tsx`).
- **Flower Garden Bottom Sheet Transition** — Smooth drawer entrance for browsing all 624 flowers (`src/components/FlowerPicker.tsx`, `src/index.css`).

All featured animations respect `prefers-reduced-motion` and can be toggled individually from the bottom dock.
