"""Deterministic production sprites: run with Pillow using the original atlas folder.
No generative alterations. Original files are read-only and hash checked.
"""
from pathlib import Path
import argparse, hashlib, json
from PIL import Image

parser = argparse.ArgumentParser()
parser.add_argument("sources", type=Path)
args = parser.parse_args()
root = Path(__file__).resolve().parents[1]
manifest = json.loads((root / "docs/VFX-ATLAS-MANIFEST.json").read_text(encoding="utf-8-sig"))
output = root / "public/echiquier/art"
folders = {"A": "ground", "B": "structure", "C": "unit", "D": "unit", "E": "status", "F": "impact", "G": "resource"}
for atlas in manifest["atlases"]:
    source = args.sources / atlas["file"]
    assert hashlib.sha256(source.read_bytes()).hexdigest() == atlas["sha256"], source
    sheet = Image.open(source).convert("RGBA")
    assert list(sheet.size) == atlas["dimensions"]
    size = atlas["cellSize"]
    folder = folders[atlas["file"][0]]
    target = output / folder
    target.mkdir(parents=True, exist_ok=True)
    for i, name in enumerate(atlas["cellIds"]):
        x, y = (i % atlas["columns"]) * size, (i // atlas["columns"]) * size
        cell = sheet.crop((x,y,x+size,y+size))
        if folder == "unit":
            # Trim uniform atlas spacing around the sculpture, retain the original artwork and alpha.
            bbox = cell.getchannel("A").point(lambda a: 255 if a > 100 else 0).getbbox()
            assert bbox
            x1,y1,x2,y2 = bbox
            cell = cell.crop((max(0,x1-10),max(0,y1-10),min(size,x2+10),min(size,y2+10)))
        for pixels in (96,192):
            sprite = Image.new("RGBA",(pixels,pixels))
            if folder == "unit":
                fit = cell.copy(); fit.thumbnail((round(pixels*.94),round(pixels*.89)),Image.Resampling.LANCZOS)
                sprite.paste(fit,((pixels-fit.width)//2,round(pixels*.94)-fit.height))
            else:
                sprite = cell.resize((pixels,pixels),Image.Resampling.LANCZOS)
            sprite.save(target / f"{name}-{pixels}.webp", "WEBP", quality=88, method=6, exact=True)
print("Prepared",sum(len(x["cellIds"]) for x in manifest["atlases"]),"sprites at 96 and 192px")
