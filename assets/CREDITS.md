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

## The room — `room/` and `plants/sill`

Oak, walnut, plaster and paint: oak_veneer_01, walnut_veneer, white_plaster_02
and white_stucco from [Poly Haven](https://polyhaven.com/textures) (CC0), through
`tools/bake/ground.py`. The things on the sill are pictures path traced here
(`tools/bake/plants.py`) from Poly Haven models (CC0): potted_plant_01, _02 and
_04, tea_set_01, vintage_binocular, concrete_cat_statue, horse_statue_01,
Lantern_01, antique_ceramic_vase_01, brass_vase_02, watering_can_metal_01,
wooden_candlestick, book_encyclopedia_set_01, decorative_book_set_01 and
lambis_shell.

## Water, smoke and animals — `fx/`

Made here, from nothing but arithmetic: `tools/bake/fx.py` works out a wind sea,
falling water and lit puffs of smoke; `tools/bake/beasts.py` models the sheep,
cattle, goats, deer, camels, ducks and herons as smooth solids and draws each
from ten sides.
