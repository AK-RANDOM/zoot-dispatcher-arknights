"""Extract type-tint RGB values from locally supplied game direction badges."""
import json
import sys
from pathlib import Path
from PIL import Image

colors = {}
for file in Path(sys.argv[1]).glob('*.png'):
    pixels = [p for p in Image.open(file).convert('RGBA').getdata()
              if p[3] > 150 and max(p[:3]) - min(p[:3]) > 45 and max(p[:3]) > 70]
    colors[file.stem] = [round(sum(p[c] for p in pixels) / len(pixels)) for c in range(3)] if pixels else [128, 128, 128]
Path(sys.argv[2]).write_text(json.dumps(colors), encoding='utf-8')
