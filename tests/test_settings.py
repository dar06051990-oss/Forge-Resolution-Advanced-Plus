import runpy
import sys
import types
import unittest
from pathlib import Path
from unittest.mock import patch

class SettingsTest(unittest.TestCase):
    def test_neo_settings_section(self):
        retired = ('rap_default_category', 'rap_alignment', 'rap_categories', 'rap_hide_unavailable', 'rap_custom_presets')
        registered = {k: object() for k in retired}
        unrelated = object()
        registered['unrelated_option'] = unrelated
        def option_info(default, label, section, **kwargs):
            elem_id, text = section  # Neo UI expects exactly two values.
            return types.SimpleNamespace(default=default, label=label, section=(elem_id, text))
        fake = types.ModuleType('modules')
        fake.shared = types.SimpleNamespace(OptionInfo=option_info, opts=types.SimpleNamespace(data={**dict.fromkeys(retired, 'old'), 'rap_categories':'SDXL,HD 720p','rap_ratios':'1:1,5:4,1.85:1','unrelated_option':42}, data_labels=registered, add_option=lambda k,v: registered.update({k:v})))
        fake.script_callbacks = types.SimpleNamespace(on_ui_settings=lambda fn: fn())
        with patch.dict(sys.modules, {'modules': fake, 'gradio': types.SimpleNamespace(CheckboxGroup=object)}):
            runpy.run_path(str(Path(__file__).resolve().parents[1] / 'scripts/resolution_advanced_plus.py'))
        self.assertEqual(set(registered), {'rap_enabled','rap_ratios','rap_visible_categories','rap_show_mp','unrelated_option'})
        self.assertIs(registered.pop('unrelated_option'), unrelated)
        self.assertEqual(fake.shared.opts.data['unrelated_option'], 42)
        self.assertTrue(all(k not in fake.shared.opts.data for k in retired))
        self.assertEqual(fake.shared.opts.data['rap_visible_categories'], ['SDXL','HD 720p'])
        self.assertEqual(fake.shared.opts.data['rap_ratios'], '1.85:1')
        for item in registered.values():
            self.assertEqual(item.section, ('resolution_advanced_plus', 'Resolution Advanced Plus'))

if __name__ == '__main__':
    unittest.main()
