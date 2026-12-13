# Lv.5 雲の上の仙人山

Entry: `lv5.html`. The title menus in Lv.1–4 and the Lv.4 diary link here.

## Gameplay

- The west altar sequence follows the nearby inscription: 木 → 火 → 土 → 金 → 水. A wrong altar resets the sequence without consuming inventory.
- Gou-wan (剛腕), the brute from Lv.1, returns using the original `makeBrute` geometry and existing cropped portrait. He presents a balance challenge, admits he needs help, then joins the final bell scene.
- Each of the 1, 3 and 9 weights cycles between its table, the left pan and the right pan. The goal is left minus right = 7: left 1+9, right 3. Check/retry and reset are always available until solved.
- Three sky-compass rings represent morning, noon and evening. A nearby sign explicitly gives east, south and west. Wrong submissions preserve the ring positions.
- Three earned seals open the north gate; the bell then offers the cooperative ending with master, disciple and Gou-wan. The final diary closes the first journey.
- The disciple button gives progressively more concrete hints for the nearest unsolved puzzle. No timer failure, irreversible item use or dead end.

## Reuse and controls

- Existing `models/shisho.glb`, `models/deshi.glb`, cropped character portraits and two matching short voice lines (`mn_d_intro2.mp3`, `mn_m_fumu.mp3`) are reused. New dialogue has no recorded voice. BGM, chimes and bell are synthesized with Web Audio.
- Common Titan Controller **1.0.0**, unchanged, is in `shared/titan-controller.js` and embedded in Lv.5. Movement uses its normalized keyboard/multitouch state. Single interactions fire directly from generated button pointerdown events to retain short taps during a slow frame. This is a game integration choice; the common held-action API is unchanged.
- Touch: left pad to move; A to interact; disciple button for hints; arrow buttons or drag the world to orbit the camera. Keyboard: WASD/arrows, Space/E/Enter/Z to interact, H for hints, Q/R for camera.
- Three.js **0.160.0** and the GLTF loader are vendored under `vendor/three-r160/`, including the upstream MIT license. Lv.5 has no CDN dependency. The pre-existing levels retain their original imports.

## Validation and limits

`review/test-lv5.py` starts its own local HTTP server and runs Playwright Chromium. Set `CHROMIUM_PATH` if no default browser is installed. Spatial setup uses the `#debug` hook to position the player, but does not set puzzle solutions, inventory, seals or the ending state. All puzzle choices go through the visible UI.

The browser test passes at 390×844, checks a short 844×390 title layout, character loading, gate collision, keyboard movement, focus loss, two simultaneous fingers and cancellation, failed puzzle retries, all three solutions, and the final diary. It records no page errors or failed HTTP responses. See `review/lv5-test-results.json` and the screenshots.

`loop.py verify --html lv5.html` passes the common input tests and exact embedding check. `loop.py doctor` reports OK. No common component modifications or promotions were made.

Physical iPhone/Safari: **NOT_TESTED**. Audible voice listening and new dialogue recording: **NOT_TESTED / NOT_RECORDED**. Headless software rendering does not establish iPhone frame rate. This chapter retains the series' stylized geometric art; it is not a photorealistic character conversion.
