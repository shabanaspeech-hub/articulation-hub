# Architecture rules

- Keep welcome-page presentation in Index and SoundCard; reuse existing mode context and sound routes so visual redesigns do not change clinical behavior.
- Keep vowel targets isolation-only through the shared SoundMovementCard and existing isolated video keys; do not generate consonant syllables or empty word levels for vowels.
- Route VC playback through target-keyed, explicitly phoneme-synthesized whole-syllable audio; never fall back to browser text interpretation, which can spell letters. Keep phoneme definitions in vcPhonemes and generated clips in the VC asset manifest, independent of other levels.
- Store welcome row grouping in soundRows independently of clinical sound colors so presentation changes preserve practice data and assets.
- Keep approved tablet/desktop cover geometry unchanged; below 500px render soundRows as centered reference rows with width/height-budgeted square tiles, so mobile refinements cannot alter larger-screen layouts or clinical data.
- Use the same rainbow-logo asset for the header, measured splash landing and generated browser/device icons to keep branding consistent.
- Route CVCV and isolated-vowel playback through fixed phoneme-synthesized clips (cvcvAudio, assets/cvcv), falling back to browser speech only when no clip exists; browser speech shortens vowels.
- Keep minimal-pair contrast sets in minimalPairs data, shown as a level after Sentences in both modes.
- Capacitor loads the bundled web build (webDir dist) without a remote server URL so native apps can start offline; native folders are generated locally by the owner, not committed from the sandbox.
- Keep the syllable-shape word inventory in syllableInventory (classified by spoken structure, not spelling) and show it via the Motor 'shapes' level, so it stays independent of per-sound levels and audio.
- WordPicture/wordPhotos prefer the bundled localWordPhotos manifest and precached public/photos WebP files, retaining Pixabay lookups only for missing targets; render uncropped subjects and no emoji substitutes so offline photos remain stable and missing images are explicit.
- Uploaded word-photo asset pointers record provenance; retain explicit public/photos copies for offline packaging and audit actual subjects in upload-review before linking filenames, so mislabeled uploads cannot silently replace correct photos.
- Record collage crop bounds and native pixel dimensions in the photo review manifest; trim labels and margins without upscaling, and hold ambiguous subjects or undersized sources for owner review to avoid misleading or softened practice pictures.
