"""Exercise the repository's inverse deformation separately from rigid runtime animation."""
import sys
from pathlib import Path
SKILL = Path(__file__).resolve().parents[3] / "skills" / "hybrid-voxel-sprite" / "scripts"
sys.path.insert(0, str(SKILL))
from svox_cli import deform_point, undeform_point
import random
rng = random.Random(731)
rand = rng.uniform
max_error = 0
for _ in range(2000):
    height = rng.randint(6, 70)
    pivot = rand(0, height)
    point = [rand(-20, 20), rand(-20, 20), rand(-pivot, height - pivot)]
    params = dict(shearX=rand(-.4, .4), shearY=rand(-.4, .4),
                  twistZ=rand(-1, 1), squashZ=rand(.6, 1.4),
                  waveAmpX=rand(-1, 1), waveAmpY=rand(-1, 1),
                  waveFreq=rand(0, 8), wavePhase=rand(-6.3, 6.3))
    deformed = deform_point(*point, params, height, pivot)
    restored = undeform_point(*deformed, params, height, pivot)
    max_error = max(max_error, *[abs(a-b) for a, b in zip(point, restored)])
print(f'SVOX 2000 samples, worst error {max_error:.4g}')
assert max_error < 1e-5
