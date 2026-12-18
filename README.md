# Forge Resolution Advanced Plus v1.1.1

Compact resolution category selector next to Width/Height, aspect ratio buttons below Seed, orientation switch and ratio lock. Txt2Img and Img2Img share one saved resolution state. The built-in 67 oriented presets are from ComfyUI-Empty-Latent-Advanced-Plus. The six permanent built-in buttons include square, 5:4, 4:3, 3:2, 16:9, 21:9; swap gives portrait variants. Additional/custom ratios are calculated when no exact preset exists. Selecting a fixed category applies the selected ratio. Auto is always the first category; entering Auto leaves dimensions unchanged. In Auto, clicking a ratio uses the last manually edited dimension as the anchor. Before manual editing (or after switching orientation), the default anchor is height for landscape, width for portrait, or the smaller dimension for square. The result is aligned and proportionally fitted to Forge limits. Manual edits never flip the selected orientation; the native swap button changes it explicitly. Auto works with the existing ratio lock and native orientation switch. No fixed preset is applied. On first use, the current dimensions are adopted; subsequent UI loads restore the saved dimensions. Settings are available under Resolution Advanced Plus; restart UI after changing settings. Width, Height, category, ratio, orientation, lock and Auto anchor are saved together in browser localStorage and restored after Forge restarts at the same browser origin and path. Switching UI presets or tabs preserves this state. If native slider limits are smaller, the displayed size is temporarily fitted without losing the saved preferred size.

## Installation

Disable **forge-neo-aspect-ratio-helper** and **--sd-webui-ar-plus** first (they alter the same controls). Extract the Forge-Resolution-Advanced-Plus folder to Forge's `extensions` directory. Alternatively, use Extensions → Install from URL with `https://github.com/dar06051990-oss/Forge-Resolution-Advanced-Plus.git`  Restart Forge completely, then hard-refresh the browser (Ctrl+F5). No dependency installation or core modifications.

## Limits

The extension respects the actual native slider minimum, maximum and step, including the inspected Neo Img2Img 2048 limit. Categories with no usable ratio are always hidden and oversized ratio buttons disabled. Visible categories uses checkboxes; Auto is always available. Alignment automatically follows the actual Forge slider step, not model architecture detection. The actual dimensions are displayed with an adjustment indicator if enabled. The Img2Img controls apply to Resize to, not Resize by. Native swap and detect-image-size controls are retained. Explicit native size imports (detect image size, paste parameters and send to a tab) can update the saved size; ordinary model preset changes do not replace it. JSON Builder Plus (Forge AI Prompt Preview 15 and later) can explicitly send a new resolution with Send to Prompt or Send Resolution; only a matching successful Gradio response becomes the new preferred size. Get Resolution does not change it. Lock follows live slider input. Numeric typing is committed on change, Enter or focus loss without recalculating intermediate digits; native swap is preserved. Category menu uses themed HTML buttons, with the lock in the first lower-row slot.

## Verification

Node.js checks cover all 67 oriented preset entries, custom presets, alignment and bounds. Mocked host input tests cover intermediate numeric digits, commit and bounds, and live range events. Python settings registration checked. The v0.1.9 test build was confirmed working by the maintainer in Forge Neo. The v1.1.0 persistence patch was confirmed working by the maintainer in Forge Neo. Additional mocked tests cover shared state, preset switches, reloads, temporary limits and native imports. The v1.1.1 JSON Builder compatibility fix was confirmed working by the maintainer in Forge Neo. Regression tests cover both generation tabs, stale and failed responses, timeouts and persistence after an explicit transfer. Compatibility with other Forge versions has not been independently verified. If the UI does not synchronize, disable the extension and report the behavior.

## Settings

- Enable Resolution Advanced Plus.
- Additional aspect ratio buttons: comma-separated ratios, shown in a separate row.
- Visible categories: choose categories with checkboxes; Auto is always available.
- Show image size info below aspect ratio buttons.

## Credits

Preset dimensions adapted from https://github.com/dar06051990-oss/ComfyUI-Empty-Latent-Advanced-Plus (based on ameyukisora's MIT-licensed Empty Latent Advanced). UI inspired by forge-neo-aspect-ratio-helper and --sd-webui-ar-plus; implemented independently. Original MIT notice retained.

### v0.1.7
- Aspect ratio buttons display proportional outline icons that follow portrait/landscape orientation, including custom ratios. No changes to resolution calculation.

### v0.1.8
- Four settings: enable, additional aspect ratio buttons, visible categories, and image size info.
- Built-in ratios are permanent. Extra ratios appear on a separate row only when supplied; equivalent ratios and their inverses are deduplicated.
- Auto is the initial category; the last category is remembered independently per tab.
- Old ratio and category allowlist settings migrate automatically. Old custom JSON presets and manual alignment overrides are no longer used.
- Size-limit protection is always active.

### v0.1.9
- Explicitly remove the five retired RAP option descriptors and their old saved values after migrating the category allowlist. Prevent stale settings after UI reload. Other extensions and active settings remain untouched.
