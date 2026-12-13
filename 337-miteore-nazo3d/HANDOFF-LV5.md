> 更新：リアル表現の現行実装と全5面の検証は [REALISM.md](REALISM.md) を参照。以下は音声版初回公開時の引継ぎ。現在のキャラは `models/realism/` のBlender製GLBで、全5ページが入力部品1.0.0を使用します。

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

- Existing `models/shisho.glb`, `models/deshi.glb`, cropped character portraits and matching short voice lines are reused. All 106 Lv.5 dialogue variants, progressive hints and the closing diary are mapped to recorded VOICEVOX audio: 105 newly generated files plus one existing matching line. The two Lv.4 lines containing 妖怪市 were regenerated with the explicit reading ようかいいち. `voices/manifest-lv5.json` is the mapping and pronunciation source. `review/generate-voices.py` reproduces synthesis with official VOICEVOX CORE 0.17.1 dependencies. Master: ちび式じい (42), disciple: ずんだもん (3), Gou-wan: 青山龍星 (81/82); the Lv.4 tanuki correction uses 雀松朱司 (52).
- Common Titan Controller **1.0.0**, unchanged, is in `shared/titan-controller.js` and embedded in Lv.5. Movement uses its normalized keyboard/multitouch state. Single interactions fire directly from generated button pointerdown events to retain short taps during a slow frame. This is a game integration choice; the common held-action API is unchanged.
- Touch: left pad to move; A to interact; disciple button for hints; arrow buttons or drag the world to orbit the camera. Keyboard: WASD/arrows, Space/E/Enter/Z to interact, H for hints, Q/R for camera.
- Three.js **0.160.0** and the GLTF loader are vendored under `vendor/three-r160/`, including the upstream MIT license. Lv.5 has no CDN dependency. The pre-existing levels retain their original imports.

## Validation and limits

`review/test-lv5.py` starts its own local HTTP server and runs Playwright Chromium. Set `CHROMIUM_PATH` if no default browser is installed. Spatial setup uses the `#debug` hook to position the player, but does not set puzzle solutions, inventory, seals or the ending state. All puzzle choices go through the visible UI.

The browser test passes at 390×844, checks a short 844×390 title layout, character loading, gate collision, keyboard movement, focus loss, two simultaneous fingers and cancellation, failed puzzle retries, all three solutions, and the final diary. It records no page errors or failed HTTP responses. See `review/lv5-test-results.json` and the screenshots.

`loop.py verify --html lv5.html` passes the common input tests and exact embedding check. `loop.py doctor` reports OK. No common component modifications or promotions were made.

Physical iPhone/Safari: **NOT_TESTED**. Human listening: **NOT_TESTED**. All 106 recorded dialogue variants are checked for browser decoding and nonzero waveform energy, and intro/final-diary playback starts are verified. Headless software rendering does not establish iPhone frame rate. This chapter retains the series' stylized geometric art; it is not a photorealistic character conversion.

## Stage music

`shared/stage-music.js` contains five original minor-key mystery scores, with distinct motifs, keys/tempos and arrangements. No commercial soundtrack is included. The village uses investigative piano, bamboo uses sparse airy tones, the valley uses flowing glass-like arpeggios, the market uses a swung nocturnal arrangement, and the mountain uses a more dramatic string-like accompaniment. Each page passes its own stage number. A lookahead scheduler keeps note timing independent of drawing; dialogue ducks the music, mute silences it, and the ending fades it out for the bell and closing voices. `review/test-stage-audio.py` verifies all five page connections and renders distinct non-silent waveforms without clipping.

Recorded speech is fetched on demand and cached. A new line cancels stale asynchronous requests and stops the previous voice. The complete manifest also covers all 27 reachable balance arrangements, wrong-answer states, gate counts, hints and the final diary. `review/lv5-voice-generation.json` records the 107 synthesis outputs (105 new Lv.5 files and two corrected Lv.4 files), approximately 7.4 MB at mono 24 kHz / 48 kbps.
