# Google Flow (Veo) Virtual Tour Storyboard & Prompt Pack

This guide lets you turn the extracted exterior architectural renders (`01`–`05`) and matched interior concept keyframes (`06`–`07`) in `assets/renders/` into a cohesive **45–60 second virtual walkthrough video** using **Google Flow** (*Frames-to-Video* + *Scene Builder / Timeline*), including a seamless exterior-to-interior walk-in sequence.

---

## Critical Quality Rules Before Generating
1. **Protect the Arabic Calligraphy:** Exterior renders (`01`, `02`, `04`) feature real Arabic calligraphy (*Ayat al-Kursi*, *Allah*, *Muhammad*, and circular medallions). Always keep camera speeds **slow and steady** (`slow push-in`, `gentle pan`, `smooth gimbal glide`). Avoid rapid zooms or orbiting directly across small script.
2. **Inspect Every Clip:** After generating each 5–8 second clip in Flow, play it back closely to verify straight columns, rigid roof lines, and unwarped calligraphy before adding it to the Timeline.
3. **Export Format:** Export final stitched video at **1080p MP4 (16:9)** for the website (`website/public/media/virtual-tour.mp4`) and optionally crop/re-frame a **9:16 vertical reel** for WhatsApp Status, Instagram Reels, and Facebook Ads.

---

## 7-Scene Shot List & Exact Veo Prompts

### Scene 1 — Aerial Compound Reveal (Establishing Shot · 6–8 sec)
- **Mode:** Frames-to-Video (Single Start Frame)
- **Input Image:** `assets/renders/05-aerial-site-masterplan.png`
- **Prompt:**
  > Photorealistic architectural drone shot descending slowly from a bird's-eye angle over a contemporary Islamic central mosque complex with a ribbed golden dome, twin minarets, interlocked courtyard parking, landscaped green gardens, and warm perimeter bollard lights. Smooth, steady cinematic descent, natural morning sunlight, crisp shadows, rigid architectural geometry, zero distortion.

### Scene 2 — Twin Minarets & Grand Facade Sweep (Hero Shot · 6–8 sec)
- **Mode:** Frames-to-Video (Single Start Frame)
- **Input Image:** `assets/renders/04-main-mosque-hero-perspective.png`
- **Prompt:**
  > Cinematic architectural exterior visualization, smooth slow gimbal tracking shot moving gently from right to left along a grand two-storey white and slate mosque with twin golden-domed minarets, arched mosaic galleries, and warm illuminated facade sconces. Bright clear sky, gentle palm and tree sway, hyper-realistic materials, stable geometry, no warping of facade inscriptions.

### Scene 3 — Courtyard Approach Toward Main Entrance (6 sec)
- **Mode:** Frames-to-Video (Single Start Frame)
- **Input Image:** `assets/renders/01-main-mosque-front.png`
- **Prompt:**
  > Smooth eye-level architectural walkthrough gliding forward across an interlocked stone courtyard toward the arched entrance colonnade of a two-storey modern mosque. Warm sunlight, palm fronds swaying softly, crisp white columns, natural depth, steady horizontal gimbal movement, photorealistic architectural render.

### Scene 4 — Walk-In Entry Transition (Exterior Threshold → Prayer Hall · 5–6 sec)
- **Mode:** Frames-to-Video (**Start Frame + End Frame** Keyframing)
- **Start Frame:** `assets/renders/01-main-mosque-front.png` *(or cropped center entrance arch)*
- **End Frame:** `assets/renders/06-interior-entrance-threshold.png`
- **Prompt:**
  > Seamless smooth forward architectural walkthrough entering through the grand arched wooden double doors of the mosque from the sunlit courtyard into a serene, luminous contemporary prayer hall. Crisp white walls, sculpted white ceiling with warm cove lighting, emerald green prayer carpets, tall illuminated arched windows. Steady eye-level glide, continuous natural lighting transition, rigid architectural lines.
- *Pro Tip:* If Flow morphs exterior details awkwardly during the doorway cross, split Scene 4 cleanly: hold a 3-second slow push toward the wooden door on `01`, dissolve smoothly (0.6s cross-dissolve in Flow Timeline or editor) into a 5-second forward glide from `06`!

### Scene 5 — Grand Two-Storey Prayer Hall & Mezzanine Reveal (7–8 sec)
- **Mode:** Frames-to-Video (Single Start Frame — or Start `06` → End `07`)
- **Start Frame:** `assets/renders/06-interior-entrance-threshold.png`
- **End Frame:** `assets/renders/07-interior-main-prayer-hall.png`
- **Prompt:**
  > Cinematic slow forward glide down the center aisle of a spacious two-storey contemporary mosque prayer hall toward the Mihrab niche, gently tilting upward to reveal the sculpted white P.O.P ceiling, warm chandeliers, upper mezzanine gallery with sleek stainless-steel and glass balustrades, and tall arched lattice windows streaming warm morning light over deep emerald prayer carpets. Photorealistic interior architectural visualization, ultra-steady camera.

### Scene 6 — Spiritual Washing Centre & Courtyard Gardens (5–6 sec)
- **Mode:** Frames-to-Video (Single Start Frame)
- **Input Image:** `assets/renders/02-washing-centre-courtyard.png`
- **Prompt:**
  > Smooth slow lateral tracking shot along a landscaped mosque courtyard garden with glowing path lights, showcasing a modern grey-and-white stone Spiritual Washing Centre annex with the main mosque minarets rising in the background. Clear daylight, subtle breeze in foreground flowers, crisp architectural edges, stable geometry.

### Scene 7 — 5 Commercial Waqf Shops (Sustainability Finale · 5–6 sec)
- **Mode:** Frames-to-Video (Single Start Frame)
- **Input Image:** `assets/renders/03-commercial-shops-waqf.png`
- **Prompt:**
  > Steady eye-level architectural pan across a clean row of five modern commercial retail shopfronts with stone-clad pillars, warm terracotta brick fascia accent, and dark bronze roll-up shutters along a paved mosque courtyard. Bright natural daylight, crisp geometry, photorealistic architectural render.

---

## Closing End-Card (Add in Any Video Editor or Canva/CapCut)
- Deep Midnight Navy (`#0F1D2B`) background with Mosque Blue (`#3A7BB9`) and Warm Sand (`#EDB893`) accents
- Inverse Horizontal Logo (`assets/logo/logo-horizontal-inverse.svg`)
- Headline: **₦500,000,000 Mosque Complex Appeal**
- Subline: **Zenith Bank PLC · 1312913910 (NGN) · 5076230045 (USD)**
- Call to Action: **Donate & Track Live Progress at `egbaodedacentralmosque.org`**

---

## 60-Second Voiceover / On-Screen Caption Script

> **[0:00–0:08 · Scene 1]** *Along the Abeokuta–Ibadan Road at Orile Emere, Odeda LGA, a landmark House of Allah is rising for generations to come.*
> **[0:08–0:16 · Scene 2]** *Welcome to the proposed Egba Odeda Central Mosque — designed to serve thousands of worshippers with dignity and beauty.*
> **[0:16–0:28 · Scenes 3–4]** *Step through the arched colonnade and walk inside into a serene, two-storey sanctuary built for prayer, reflection, and Qur'anic learning.*
> **[0:28–0:36 · Scene 5]** *Spacious main and upper mezzanine prayer halls, bathed in natural light.*
> **[0:36–0:44 · Scene 6]** *Outside, the complex includes a Multipurpose Hall and a dedicated Spiritual Washing Centre to honour our community with dignity.*
> **[0:44–0:52 · Scene 7]** *And five modern Waqf commercial shops — ensuring this mosque sustains its own upkeep for decades.*
> **[0:52–1:00 · End Card]** *Our committee target is ₦500 million. Every block, every bag of cement, every naira builds your Sadaqah Jariyah. Donate today at egbaodedacentralmosque.org.*

---

## Wiring the Finished Video Into the Website
Once exported from Google Flow, drop your MP4 at:
`website/public/media/virtual-tour.mp4`
and rebuild (`npm run build`). The website's **Virtual Tour** section will automatically display the playable HTML5 video player alongside the interactive site map and gallery.
