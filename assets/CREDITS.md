# Where the pictures and sounds come from

Everything here is in the public domain (CC0) and was reworked for the page by
the scripts in `tools/bake/`. No credit is asked for; it is given gladly.

## Skies — `sky/`

Photographed as HDRIs and published by [Poly Haven](https://polyhaven.com/hdris/skies)
(CC0). `sky/sky.json` names the source of
each (`src`). `tools/bake/skies.py` takes the part of the sky the window can
see, measures its light, and packs it.

## Ground and rock — `ground/`

Scans from [Poly Haven](https://polyhaven.com/textures) and
[ambientCG](https://ambientcg.com) (`turf`), CC0. `ground/ground.json` names the
source of each. `tools/bake/ground.py` keeps how each departs from its own mean
colour, so the place's palette still sets the hue.
