

<!-- TITAN_GAME_LOOP -->
## Titan game loop
- For game creation and game changes, use the personal `titan-game-loop` skill.
- Reuse `shared/titan-controller.js`; keep game speed, camera style, and theme in game-specific configuration.
- Record feedback in `.titan-loop/state.json` through the skill's script. Promote general fixes only after regression validation; do not lose project-only choices.
- Before claiming completion, verify the current game and common component, then run the skill's `doctor`. Report untested physical-device behavior honestly.
- Keep the common skill assets as the single source. Persist asset improvements using skill-creator; copying a file into this project alone does not improve future projects.
<!-- /TITAN_GAME_LOOP -->
