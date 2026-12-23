# Where the pictures and sounds come from

Everything here is in the public domain (CC0, or for the sounds the Public Domain Mark) and was reworked for the page by
the scripts in `tools/bake/`. No credit is asked for; it is given gladly.

## Skies — `sky/`

Photographed as HDRIs and published by [Poly Haven](https://polyhaven.com/hdris/skies)
(CC0). `sky/sky.json` names the source of
each (`src`). `tools/bake/skies.py` takes the part of the sky the window can
see, measures its light, and packs it.

## Ground and rock — `ground/`

Scans from [Poly Haven](https://polyhaven.com/textures) and
[ambientCG](https://ambientcg.com) (`turf`), CC0. `ground/ground.json` names the
source of each, the walls and roofs among them: stone_brick_wall_001 (`ashlar`),
red_bricks_04, weathered_plank_siding (`boards`), roof_07 (`tiles`),
roof_slates_03 and concrete_wall_004. `tools/bake/ground.py` keeps how each departs from its own mean
colour, so the place's palette still sets the hue.

## Trees, shrubs, grass and flowers — `plants/`

Pictures path traced here, in Blender, from plants scanned and modelled by
[Poly Haven](https://polyhaven.com/models) (CC0): fir_tree_01, pine_tree_01, the
fir and pine saplings, jacaranda_tree, tree_small_02, island_tree_01 and _02,
searsia_burchellii and _lucida, othonna_cerarioides, wild_rooibos_bush,
grass_medium_01 and _02, celandine_01, fern_02 and the ursinia, gazania,
heliophila, empodium and stinkkruid flowers. The palms are grown by
`tools/bake/palm.py` and the heather by `tools/bake/heath.py`. `tools/bake/plants.py` lights each plant from six sides in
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

## Sound — `sound/`

Field recordings in the public domain, cut to loops by `tools/bake/sound.py`.
All but one are from [Radio Aporee](https://aporee.org/maps/) by way of
archive.org, each marked there with the Public Domain Mark 1.0; the source of
each is `https://archive.org/details/<item>`.

| File | Recording | By |
|---|---|---|
| `wind-leaves` | aporee_37592_43037 | john grzinich |
| `wind-open` | aporee_14377_16731 | Frank Schulte |
| `wind-cold` | aporee_59166_67894 | Bojan Marusic |
| `birds-field` | aporee_38588_44101 | Felix Blume |
| `birds-wood` | aporee_64073_73890 | Peter Cusack |
| `birds-warm` | aporee_33795_38875 | Neville Smithers |
| `gulls` | aporee_12919_15140 | (see the item) |
| `surf` | aporee_54709_62567 | Piotrek Zyla |
| `lap` | aporee_57020_65220 | alas23/sala |
| `stream` | [Rocky Mountain National Park sound library](https://www.nps.gov/romo/learn/photosmultimedia/sounds-ambient-soundscapes.htm), Black Canyon | J. Job, National Park Service |
| `falls` | aporee_57160_65424 | Bojan Marusic |
| `rain` | aporee_68550_79418 | collettivocromocinque |
| `downpour` | aporee_64692_74671 | alas23/sala |
| `thunder` | aporee_41798_47650 | Felix Blume |
| `crickets` | aporee_65622_75786 | henry.yohann |
| `frogs` | aporee_45956_52199 | carsten stabenow |
| `city` | aporee_59227_67974 | Oleg Rosenfeld |
