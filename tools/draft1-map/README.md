# Map data for /draft1

`public/draft1/` is a hidden draft of a scroll-story home page. These scripts made its data. The page now uses only `buildings.bin` (step 4) and the files from step 5; steps 3 and 4 also make the textures of the first version.

1. `fetch.py <dir>` downloads the source images: USGS/USDA aerial photos, NASA Blue Marble and Black Marble, and Mapzen elevation tiles.
2. Save building outlines from the Overpass API as `<dir>/osm.json`, and a campus aerial photo as `<dir>/naip2.jpg`. The bounding box is in `tex.py`.
3. `tex.py <dir>` resamples every image to squares centred on campus.
4. `grade.py <dir>` matches the colours and writes the textures, `height.bin`, `buildings.bin` and `trees.bin` to `<dir>/out`.
5. `terrain_photos.py <dir> public/images public/draft1/data` makes `valley.bin` and the grey photos.

Python packages: numpy, scipy, pillow.
