# Realism revision — all five stages

The game retains its stylized Japanese world. These are real geometry, material,
animation, IK, lighting and audio changes; they do not make the game photographic.

| Technique | Implementation / evidence |
| --- | --- |
| 1. Detailed models | Blender 4.3.2 authors master, disciple and Gou-wan: tapered limbs, articulated joints, ears/nose/eyes, individual fingers, cloth lapels/folds, beard strands. `art/characters-realism.blend`, reproducible `art/build_characters.py`, `models/realism/*.glb`. Original models remain untouched. |
| 2. PBR | Opaque world and character surfaces use `MeshStandardMaterial`, roughness/metalness classes and ACES exposure. The bells receive a metallic surface treatment. |
| 3. Microstructure | Deterministic tangent-space normal maps and roughness maps for stone, wood, cloth and metal; skin uses a much smaller normal amplitude. Generated maps avoid extra network assets. |
| 4. HDR environment | A linear floating-point sky radiance texture containing values above 1 is filtered through `PMREMGenerator` for actual image-based illumination/reflection. This is a procedural HDR environment, not a photographic HDRI. |
| 5. Soft shadows | PCF soft shadow maps, normal bias, and a light/shadow frustum following the player; 512/1024 maps for the mobile budget. |
| 6. AO | A 512px static contact-occlusion atlas is baked from the solid collider footprints and sampled in world space in PBR shading. This is a lightweight static approximation, not GTAO or ray-traced AO. |
| 7. Skeletal animation | Blender-generated, weighted skin meshes with 22 bones and Idle/Walk/PushBell clips. `AnimationMixer` crossfades modes according to actual movement and finale state. |
| 8. IK | `CCDIKSolver` corrects foot placement against low walkable geometry. Gou-wan's two hand chains target the actual moving striker in the Lv.5 finale. IK changes visuals, not player collisions or puzzle answers. |
| 9. Atmosphere | Distance fog remains stage-specific; an added height-dependent haze and drifting peripheral mist layers give depth while keeping signs/puzzle objects readable. |
| 10. Spatial audio | Footstep and inharmonic bell buffers play through `PositionalAudio`, with a listener following the player and camera orientation, plus stereo convolution reverb. Existing dialogue, pronunciation fixes, music and volume ducking remain connected. |

All runtime effects are in `shared/realism.js`. Blender exports contain the actual
skin weights and animation clips; the browser does not substitute procedural
boxes for Blender characters. The three exported characters total 34,704 triangles.

## Progression and input

All five pages now use unchanged Titan Controller 1.0.0 for normalized movement
and independent touches. Discrete interaction/hint buttons are handled at pointer
down to keep short taps from being lost between draw frames. Legacy page scripts
remain responsible for puzzle state, collision, hints and endings. Ending dialogue
can advance with A/Space; the previous `S.ending` early-return bug is fixed.

The #debug interface exposes observation and spatial setup for tests. Tests do not
set inventory, puzzle solutions, completion flags or ending flags. Teleporting to
an interaction in a test is not evidence of a manual walk through every corridor.

## Validation

- `review/test-journey.py`: start, clue interactions, all puzzle actions, diaries in Lv.1–4. Visible choices are used; spatial setup uses #debug positions.
- `review/test-lv5.py`: start through the final diary, failed and successful puzzle submissions, two fingers, keyboard/focus reset, all 106 recorded voice variants.
- `review/test-realism.py`: actual rig clips and bone count, skin materials/maps, HDR environment, AO texture, foot IK error, movement footsteps, bell playback and a close view using the real renderer.
- `review/test-stage-audio.py`: five page/score connections and distinct non-silent score renders.
- `review/check_blender_exports.py`: actual per-character game GLBs reimported into Blender and measured against source in the same REST pose. All three match triangle counts and bounds within 0.000001 units. Source bytes remain unchanged.

The generic Blender roundtrip reports a bounds mismatch when it compares animated
poses; its first unfiltered import also counts Blender's generated bone-shape
meshes. The targeted REST-pose check excludes those helper meshes and validates the
actual game exports. These two scopes are not interchangeable.

Physical iPhone/Safari operation, native mobile frame rate and human listening to
the sound balance remain **NOT_TESTED**. Headless Chromium uses software rendering;
its frame timing does not predict an iPhone's GPU performance.
