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

## Trees, shrubs, grass and flowers — `plants/`

Pictures path traced here, in Blender, from plants scanned and modelled by
[Poly Haven](https://polyhaven.com/models) (CC0): fir_tree_01, pine_tree_01, the
fir and pine saplings, jacaranda_tree, tree_small_02, island_tree_01 and _02,
searsia_burchellii and _lucida, othonna_cerarioides, wild_rooibos_bush,
grass_medium_01 and _02, celandine_01, fern_02 and the ursinia, gazania,
heliophila, empodium and stinkkruid flowers. The palms are grown by
`tools/bake/palm.py`. `tools/bake/plants.py` lights each plant from six sides in
turn, and the page mixes the six for whatever sun it has.

## Water, smoke and animals — `fx/`

Made here, from nothing but arithmetic: `tools/bake/fx.py` works out a wind sea,
falling water and lit puffs of smoke; `tools/bake/beasts.py` models the sheep,
cattle, goats, deer, camels, ducks and herons as smooth solids and draws each
from ten sides.
