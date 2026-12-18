# Changelog

## v1.1.1

- Fix JSON Builder Plus (Forge AI Prompt Preview 15) resolution transfers being overwritten by RAP persistence.
- Accept only matching successful Send to Prompt / Send Resolution confirmations; ignore Get Resolution, stale or failed responses and timeouts.
- Keep shared resolution persistence and existing preset protection unchanged.
- Add regression coverage for txt2img, img2img, failed transfers and restart persistence. Maintainer-confirmed on Forge Neo.

## v1.1.0

- Save Width, Height, category, aspect ratio, orientation, lock and Auto anchor in a shared browser state.
- Preserve the selection across UI presets, txt2img / img2img, UI rebuilds and Forge restarts at the same address.
- Fit temporarily to the actual slider limits without losing the preferred resolution.
- Preserve intentional native size imports and orientation swaps.
- Add persistence regression tests. No dependencies or Forge core changes.

## v1.0.0

First public release, based on the maintainer-tested v0.1.9.

- 67 resolution presets, seven categories and Auto mode.
- Permanent ratio buttons with proportional icons and optional additional row.
- Live ratio lock, manual input support and native orientation switch.
- Automatic Forge dimension limits and alignment.
- Four compact settings and independent category memory per tab.
- No additional dependencies or core modifications.
