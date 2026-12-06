"""Forge Resolution Advanced Plus v1.0.0: UI only."""
import gradio as gr
from modules import shared, script_callbacks

CATEGORIES = ['SD 1.5', 'SDXL', 'HD 720p', 'FHD 1080p', '2K', 'QHD', '4K']


def register_settings():
    section = ('resolution_advanced_plus', 'Resolution Advanced Plus')
    # Migrate the old comma-separated allowlist without changing existing selections.
    data = shared.opts.data
    if 'rap_visible_categories' not in data and 'rap_categories' in data:
        names = [x.strip() for x in str(data['rap_categories']).split(',') if x.strip()]
        if names:
            data['rap_visible_categories'] = [x for x in CATEGORIES if x in names]
    # Forge retains registered option descriptors during a UI reload.
    # Remove only retired options owned by this extension, after migration.
    for key in ('rap_default_category', 'rap_alignment', 'rap_categories',
                'rap_hide_unavailable', 'rap_custom_presets'):
        shared.opts.data_labels.pop(key, None)
        data.pop(key, None)
    options = {
        'rap_enabled': shared.OptionInfo(True, 'Enable Resolution Advanced Plus (restart UI)', section=section),
        'rap_ratios': shared.OptionInfo('', 'Additional aspect ratio buttons (comma separated, e.g. 1.85:1, 2.39:1)', section=section),
        'rap_visible_categories': shared.OptionInfo(CATEGORIES.copy(), 'Visible categories (Auto is always available)', component=gr.CheckboxGroup, component_args={'choices': CATEGORIES}, section=section),
        'rap_show_mp': shared.OptionInfo(True, 'Show image size info below aspect ratio buttons', section=section),
    }
    # Strip the built-in ratios from old settings; keep custom entries in order.
    if 'rap_ratios' in data:
        builtins = {round(max(a/b,b/a),8) for a,b in [(1,1),(5,4),(4,3),(3,2),(16,9),(21,9)]}
        extra = []
        for item in str(data['rap_ratios']).split(','):
            item = item.strip()
            try:
                a,b = map(float,item.split(':'))
                if a>0 and b>0 and round(max(a/b,b/a),8) not in builtins:
                    extra.append(item)
            except (ValueError, ZeroDivisionError, OverflowError):
                pass
        data['rap_ratios'] = ','.join(extra)
    for key, info in options.items():
        shared.opts.add_option(key, info)


script_callbacks.on_ui_settings(register_settings)
