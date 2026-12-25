# Map data for /draft1

`public/draft1/` is a hidden draft of a scroll-story home page. These scripts made its data. The page uses only `buildings.bin` (step 4) and `globe.bin` (step 5).

1. `fetch.py <dir>` downloads the source images: USGS/USDA aerial photos, NASA Blue Marble and Black Marble, and Mapzen elevation tiles.
2. Save building outlines from the Overpass API as `<dir>/osm.json`, and a campus aerial photo as `<dir>/naip2.jpg`. The bounding box is in `tex.py`.
3. `tex.py <dir>` resamples every image to squares centred on campus.
4. `grade.py <dir>` matches the colours and writes the textures, `height.bin`, `buildings.bin` and `trees.bin` to `<dir>/out`.
5. `globe_points.py <dir>/out/globe.webp globe.bin` picks land and coast points for the dot globe.

Python packages: numpy, scipy, pillow.
