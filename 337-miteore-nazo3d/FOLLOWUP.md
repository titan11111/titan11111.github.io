# 2026-12-13 feedback revision

- Lv.1–4 can be played in any order. Reaching each clear diary records that stage in localStorage (`miteore-stage-progress-v1`). Four clears unlock Lv.5. Its direct URL and start event are gated too. Lv.5 retains the final journey ending. Progress is per browser/device; blocked browser storage falls back to the current page only.
- All hint buttons are labeled **弟子**. Entry guidance gives a location and a clue on the second request, then advances to the nearest relevant unsolved puzzle even if the entry sign remains unread. Subsequent puzzle hints retain their gradual answers.
- Shared dialogue CSS places the speaker label inside the scrollable panel and resets scroll on each new line.
- Village flags now say 鐘の広場 and 鏡の庭, matching the destinations. The merchant gives the existing lantern clue; he is not a shop or a required quest. A Blender merchant mesh makes the speaker visible beside the stall.
- Blender references checked against `ref/ref_master_front.png` and `ref/ref_deshi_front.png`: restored the master's staff, orb, gourd, long robe, sandals and hair; disciple now has dark trousers, sandals, loose sleeves and a smile. These remain stylized meshes; matching the reference illustration's face and expression exactly is not established.
- `review/pronunciation.py` separates speech text from displayed text. The confirmed correction 通る→とおる is recorded in `review/reading-audit.json` with VOICEVOX kana. Context-sensitive units, radicals, proper names, signs and arithmetic are normalized. Additional hint readings and pronunciation overrides use new file paths to bypass stale audio caches. No claim of full human listening or perfect accent.
- Five original Chinese-adventure scores replace the earlier mystery mood. Each has its own tempo, harmony, A/B melodies and instrumentation, in a 32-bar intro/A/B/breakdown/return form. Dialogue ducking, mute and clear fade remain. No existing game melody or recording is copied.

## Verification

- `test-journey.py`: real puzzle interactions and clears in order **3→1→4→2**, same browser storage, Lv.5 unlocked only after the fourth clear. Debug changes position only.
- `test-lv5.py`: actual Lv.5 puzzles through final diary, wrong answers, keyboard/touch emulation, 107 recorded variants decoded. This test seeds the four prerequisite clears; the preceding journey tests earning them separately.
- `test-feedback.py`: all five pages, three viewport sizes, speaker bounds and text placement, 弟子 label, merchant rig and real merchant interaction.
- `test-progress.py`: selection UI, direct URL lock, synthetic start prevention, order-independent clears and persistence after reload. Puzzle scripts deliberately excluded; this is a progress-module test.
- `test-stage-audio.py`: complete 32-bar offline rendering of all five distinct, non-silent scores; peaks below clipping. This does not establish subjective musical quality.
- `check_blender_exports.py`: source/reimport rest-pose bounds and triangle count for four actors; Blender source unchanged by inspection. `test-realism.py` confirms actual target skin, clips, walking, foot IK and audio.
- TitanController v1.0.0 unchanged. Input verify and doctor pass. Physical iPhone and full human voice/BGM listening remain NOT_TESTED.
