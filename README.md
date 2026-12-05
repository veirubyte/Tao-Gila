# 🏮 TAO-GILA: The Coin of Fate
### *Barya ng Tadhana*

> **⚠️ IMPORTANT FOR AI ASSISTANTS:** Read [AI_GUIDE.md](AI_GUIDE.md) in full before making any code changes.

**Tao-Gila** is a first-person 3D Filipino psychological horror game built directly for desktop and mobile browsers. Trapped in a cursed 1995 *barangay* caught between the living and the dead, your only weapon is an ancient 1995 *Piso* coin and a flickering *gasera* oil lamp.

## 👁️ The Premise
After discovering a stranded phone in the dark, you awaken inside a provincial bedroom under a *kulambo*. Outside lies **Sitio Tao-Gila**—an interconnected, fog-shrouded *barangay* erased from the map during the **October 31, 1995 eclipse**. Explore four distinct districts, collect seven *Talaarawan* journal pages, confront five legendary creatures of Philippine folklore, and decide the fate of the 1995 pact.

## 🎮 Gameplay Features
*   **Tactical Coin Combat & Curses**: Call Heads or Tails in 3D coin-toss battles. Wager your soul (`[W] Soul Wager`) for 2× damage, or use **Asin at Bawang** (`[3]`) and **Tabako** (`[4]`) to counter creature curses—from the *Tikbalang's* sensory *guni-guni* and the *Tiyanak's* skull decoy to the *Manananggal's* blood-drain and the *Kapre's* Balete smoke.
*   **Active Jumpscare & Horror Director**: Dynamic anticipation light dips, monster lunge jumpscares with crimson claw strikes, lightning & thunder over the barangay, 3D fog stalkers that dissolve under your *Gasera*, and a low-HP heartbeat.
*   **Non-Linear Barangay & Landmarks**: Freely navigate the **Central Plaza** (with wishing well and directional signpost), **West Bamboo Grove**, **East Chapel & Graveyard**, **NW Barrio School**, and **NE Creek & Colossal Balete Tree** before unlocking **The Stick Mansion**.
*   **Held 3D *Gasera* Lantern**: Real-time camera-synced oil lamp and spotlight illuminating both desktop and mobile viewports—press `[F]` (or tap `🏮`) to flare the flame and banish shadows.
*   **Revisitable *Aling Nena's Sari-Sari Store***: Spend Silver *Pilak* (earned from shrines, lore pages, and battles) on healing water, blessed salt, tabako, or an *Anting-Anting* charm.
*   **Dual Endings & Checkpoint Saves**: Automatic `localStorage` checkpoints and two distinct endings based on your final choice at the chest.

## 🛠️ Technical Stack
*   **Core**: Vanilla JavaScript (ES6+ / IIFE modules on `window.TG`)
*   **Rendering**: Three.js (r128) with procedural textures (*sawali*, weathered plaster, corrugated *yero*, bark), additive volumetric halos, and a mobile-safe 6-light dynamic pool
*   **Aesthetics**: Custom CSS3 design system with the Colonial Gold, Mahogany, and Aged Bone palette
*   **Audio**: Live procedural synthesis via Web Audio API (wind, night crickets, footsteps, monster shrieks, thunder, heartbeat, and jumpscare stingers)

---
*Author: Jake Roi Eloreta*
