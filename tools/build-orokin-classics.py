"""Slice and scale the six generated orthodox sprites; original source is immutable."""
from pathlib import Path
from hashlib import sha256
from PIL import Image

root = Path(__file__).resolve().parents[1]
source = root / 'docs/orokin-classical-reference.png'
assert sha256(source.read_bytes()).hexdigest() == '86cb16238776a7a083f87be1e0970e0ef846c2908b89bec767a2885fa1b76426'
sheet = Image.open(source).convert('RGBA')
assert sheet.size == (1536, 1024)
# The generated row spacing was not exactly halfway. The transparent gap is y=435..465.
assert not sheet.getchannel('A').crop((0, 435, 1536, 466)).point(lambda a: 255 if a >= 32 else 0).getbbox()
for i, (name, height) in enumerate(zip(('pawn','knight','bishop','rook','queen','king'), (116,148,150,144,164,170))):
    col = i % 3
    cell = sheet.crop((512*col, 0 if i < 3 else 453, 512*(col+1), 453 if i < 3 else 1024))
    box = cell.getchannel('A').point(lambda a: 255 if a >= 32 else 0).getbbox()
    assert box is not None
    a,b,c,d = box
    assert a > 3 and b > 3 and c < cell.width-3 and d < cell.height-3
    sprite = cell.crop((a-3,b-3,c+3,d+3))
    sprite.thumbnail((176,height), Image.Resampling.LANCZOS)
    tile = Image.new('RGBA',(192,192))
    tile.alpha_composite(sprite,((192-sprite.width)//2,180-sprite.height))
    for size in (96,192):
        final = tile if size == 192 else tile.resize((size,size),Image.Resampling.LANCZOS)
        final.save(root / f'public/echiquier/art/unit/{name}-{size}.webp', 'WEBP', quality=88, method=6)
