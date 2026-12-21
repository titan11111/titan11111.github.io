# Reusable human asset instructions

This directory is a reusable character base, asset ID `titan-human-v1`, not a finished game character.

1. Read README.md, manifest.json and HUMAN-MOTION-NOTES.md before reuse.
2. Append the `TITAN_Human_Base` collection from titan-human.blend into a new project file. The studio is separate. Preserve the source asset unless the user explicitly requests an update to the common base.
3. Keep derived characters in their own project; use a new filename/version. Preserve meters, Z-up, forward -Y unless the target pipeline explicitly converts them.
4. Record what is implemented, approximated and missing. Do not claim muscle-force simulation, medical correctness, exact foot locking or target-engine validation.
5. Review rest pose and animation from front, side and back. Check deformed foot minimum height, leg segment lengths and loop endpoints after changing proportions or weights.
6. Do not enable arbitrary embedded scripts to open this asset. Motion is baked into Blender animation data.
7. The public repository contains original asset data and an original summary, not the user's uploaded article text or the reference author's program.
8. A Mac Desktop location is a proposed local working copy, not an automatically synchronized or remotely accessible folder.
