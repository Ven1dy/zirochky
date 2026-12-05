"""blender --background --factory-startup --python art/blender/render_hero.py -- <id> [preview]"""
import importlib
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
sys.path.insert(0, os.path.join(HERE, "heroes"))

import toonkit  # noqa: E402

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
hero_id = argv[0]
preview = len(argv) > 1 and argv[1] == "preview"
mod = importlib.import_module(hero_id)
out = toonkit.render_hero(hero_id, mod.build, mod.pose, preview)
print("RENDERED", hero_id, "->", out)
