# AETHER // TWIN OS — Spatial 3D Digital Twin & AI Facility Copilot

[![Live Demo](https://shields.io)](https://github.io)
[![React 19](https://shields.io)](https://react.dev)
[![Three.js](https://shields.io)](https://threejs.org)
[![TypeScript](https://shields.io)](https://typescriptlang.org)

An interactive WebGL 3D digital twin and autonomous building operations HUD designed with a **Tesla Energy** & **Apple visionOS** spatial aesthetic. Bridges real-time BIM telemetry, multi-mode X-Ray rendering, and AI incident response playbooks with automated Markdown audit logs.

🔗 **Live Interactive Demo:** [https://sivla7.github.io/aethertwin-3d/](https://github.io)  
👤 **Portfolio:** [https://vladsivenkov.com/projects.html](vladsivenkov.com)

---

## Key Features & Spatial Architecture

* **Multi-Mode Spatial Render Dock:**
  * **CAD Glass** — Physically grounded architectural visualization with ACES Filmic tone mapping, soft contact shadows, and selective post-processing (`Bloom`, `Vignette`).
  * **Thermal X-Ray** — Selective facade glazing transparency (`Translucent_Glass_Blue`) revealing interior thermal zone volumes across building levels without Z-fighting artifacts.
  * **Energy Bus** — Microgrid topology view highlighting vertical energy conduits and load distribution between rooftop solar generation and server infrastructure.

* **Tesla-Style Vertical Conduits & LiDAR Scan Pulse:**
  * Animated vertical busbars with photon telemetry pulses that dynamically accelerate and shift to alert states during incidents.
  * Rectangular perimeter LiDAR scan frame and ground radar wave triggered on node focus or mode switches.

* **Interactive Floor Zones & 3D HUD Callouts:**
  * Direct 3D floor selection with smooth damped camera transitions (`CameraRig`), orbital `Auto-Tour` mode, and floating screen-space telemetry badges.

* **AI Facility Copilot & Chaos Simulation:**
  * Simulates critical facility scenarios (*Server Overheat*, *Water Riser Breach*, *Peak Grid Outage*) with real-time dynamic lighting, live SVG telemetry wave, interpolated numeric counters, and one-click `.md` audit log export.

* **Native-Style Mobile Bottom Sheet (`100dvh`):**
  * Responsive mobile field mode featuring a collapsible visionOS-inspired bottom sheet and automatic portrait camera framing so the 3D building stays unobstructed.

---

## Tech Stack

* **Core:** React 19, TypeScript, Vite 8
* **3D & Post-Processing:** Three.js, React Three Fiber (`@react-three/fiber`), `@react-three/drei`, `@react-three/postprocessing`
* **Styling & UI:** Tailwind CSS v4 (Spatial Glassmorphism), Lucide React

---

## Local Development

```bash
npm install
npm run dev
```

## Author

**Vladislav Sivenkov** — IT Project & Product Manager | Design Lead  
Website: [vladsivenkov.com](https://vladsivenkov.com/projects.html) • GitHub: [@SIVLA7](https://github.com/SIVLA7)
