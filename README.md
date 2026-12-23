# AgniVanam — AI-Powered Wildfire Prediction and Autonomous Containment Digital Twin

**Predict the fire. Protect the future.**

Ooty Hacks 2026 | Mission 01 — The Fireline


## Start here

Extract the complete ZIP. Open index.html in current desktop Chrome or Edge. No npm, server, account or network is needed to run the compiled application. Enable hardware acceleration for the 3D views. The 2D benchmark remains available without WebGL. The opening panoramic landscape is an artistic rendering of the Ooty DEM with simulated vegetation, weathering and an invented fire. It does not show a current event.

1. Choose Jury demo for the guided two-minute synthetic exercise or Launch workspace for manual control. The Public explorer simplifies the controls. Click the AgniVanam wordmark to reopen the introduction.
2. Open Parallel universe. Compare the same seeds and move the shared timeline. Choose Intelligence for Monte Carlo, dispatch rationale and downloadable results.
3. Open Blackout, choose Hide 75%, then Reconstruct. The outage model reuses trained classifiers with reduced recent thermal input. Select CAL01 test to inspect labelled truth. In Model validation, compare four targets, precision-recall and calibration curves, confusion counts, spatial errors and grouped feature importance.
4. Open What-if lab. The sliders change wind direction relative to the starting vector, wind magnitude, temperature, relative humidity, fuel, moisture, rainfall, response delay and fleet size. A dedicated worker calculates paired previews. Apply reruns the simulation. Save JSON stores settings, not personal data. Restore in the same geographic window. The optional sensor selector changes only the reconstruction layer.
5. Ask the offline Copilot “Why U3?”, “What if we have 3 units?”, “Compare strategies”, “Weather”, “Next risk” or “Status”. This is a deterministic intent parser and simulator, not a general language model. It cannot answer arbitrary incident questions.
6. Choose Terrain atlas, select a location, then Simulate here. Or use Ooty twin for a default window. Historical replay and the Ooty map are separate. The regional thermal records do not establish a fire in Ooty.

### Geographic experiment

The 64 × 64 simulation samples a 6.4 km window from a 256 × 256 terrain raster. The centre is constrained to the available area. A selection near the edge is quantised to the nearest in-window 100 m cell. If it samples water the default moves to the first burnable cell. The resulting cell ID is shown in the header. The window can be specified with index.html?region=ooty&x=143&y=102&hour=0&cell=2015 (x and y are DEM pixel indices clamped to 86–169, hour is the UTC offset from March 1, 2024 clamped to 0–144). Use the ignition-cell field in Configure to move the origin. Only the synthetic workspace runs Blackout or the guided benchmark.

OpenFreeMap zoom 14 polygons are rasterised with the terrain. Indicative fuel weights are wood 0.82, grass/farmland 0.51, built land 0.16, water 0, buildings 0.02, sand 0.04 and unmapped 0.44. Initial geographic moisture is assumed 0.23. Data sources shows the unmatched-cell count. Building boxes are symbolic occupied cells and map coverage is incomplete. Roads are visual overlays. The synthetic agents still move in straight lines. A single historical hourly weather series is applied to the whole window. Rain adds 0.006 times the hourly millimetres per step to a wetness proxy with 2% decay each tick, capped at 0.65. Humidity and fuel adjustments are bounded. No fuel moisture measurement, locally fitted fire law, current perimeter, road access, dispatch clearance or validated emergency routing is provided. Never use this exercise for real dispatch, evacuation or predictions of imminent harm.

### Historical replay and science

The NASA South Asia export contains 1,361 MODIS thermal detections between 15 and 22 December 2026 UTC, with an incomplete final day. It contains no detections inside the Ooty DEM. Replay displays acquisition times in hourly bins. The historical comparator predicts yesterday’s unique 1° cells today and scores current overlap, missed cells and unmatched predictions. It evaluates thermal detection persistence, not the synthetic wildfire model. Satellite gaps and non-fire heat sources affect these counts. Weather is one point at 25.15 N, 84.1 E. No live feeds are implied.

Scientific plots use CAL01 step 66 only. Calibration plots observed fractions versus mean predicted probability in nonempty deciles. The precision-recall curve is subsampled for display. Importance is the change in raw Brier error from one grouped permutation. The logistic and XGBoost baselines use the same split as the deployed histogram boosting model. Only the deployed model enforces the physical probability bounds. Additional comparisons are descriptive, not independent multi-incident validation.

### Data and licence notes

* Mapzen Terrain Tiles, AWS Open Data, https://registry.opendata.aws/terrain-tiles/ . See the atlas section below for the elevation source.
* © OpenStreetMap contributors, https://www.openstreetmap.org/copyright . OpenFreeMap, https://openfreemap.org/ , OpenMapTiles schema, https://openmaptiles.org/ . Tiles from https://tiles.openfreemap.org/planet/20261220_080001_pt/14/{x}/{y}.pbf for x 11680–11683 and y 7668–7671. The included OSM-derived vector and coverage database is available under ODbL 1.0, https://opendatacommons.org/licenses/odbl/1-0/ . Retain attribution.
* Open-Meteo historical weather, https://open-meteo.com/en/docs/historical-weather-api , CC BY 4.0, https://creativecommons.org/licenses/by/4.0/ . Ooty request at 11.41 N, 76.695 E for March 1–7 2024. Replay request at 25.15 N, 84.1 E for December 15–22 2026. Hourly UTC, m/s, degrees Celsius, millimetres. Data subset and vector conversion by this project.
* NASA FIRMS MODIS C6.1 NRT, https://firms.modaps.eosdis.nasa.gov/data/active_fire/modis-c6.1/csv/MODIS_C6_1_South_Asia_7d.csv . The URL rotates; the archived CSV is included. Coastlines from Natural Earth, https://www.naturalearthdata.com/ . Maps omit political borders.
* Original vehicle asset generated by vehicle.cjs. The bundled offline reader handles this single glTF 2.0 asset. See THREE-LICENSE.txt and FRONTEND-LICENSES.txt for third-party software.

### Development and optional deployment

Node 24 and Python 3.14 were used locally. Dependencies require network access once unless cached. Keep web/fireline.js with the HTML for offline use.

    npm ci --ignore-scripts
    npm run build
    npx tsc -p tsconfig.json
    npm test
    node verify.js
    node paired.js
    python -m pip install -r api-requirements.txt pytest httpx
    python -m pytest -q test_server.py
    npm run browser

Playwright uses installed Chrome with a temporary localhost test server. The 3D shader and dual viewport costs depend on the graphics driver. The scientific model pipeline is documented below. Run node decode.mjs then python regional.py to regenerate the geographic bundles from the supplied tiles and snapshots (Pillow required). Run node vehicle.cjs to regenerate the glTF and embedded asset.

To enable the service worker and read-only API, run python -m uvicorn server:app --host 127.0.0.1 --port 8000 and visit http://127.0.0.1:8000/ . The service worker caches the asset manifest on the first completed visit. Increment CACHE in sw.js on updates. API endpoints include /api/health, /api/elevation?lon=76.695&lat=11.41 and /api/detections?west=76&south=11&east=77&north=12 . The UI uses bundled data; the API is an optional integration surface. It reads CSV unless DATABASE_URL is configured.

For the optional PostGIS deployment, set FIRELINE_DB_PASSWORD to a strong URL-safe value in the process environment, then run docker compose up --build. The first database initialization imports the snapshot. The Compose service binds to localhost. Only the Compose configuration was checked here because Docker Desktop's daemon was unavailable. Use isolated hosting and add authenticated access, monitoring, security review, operational validation and data agreements before considering any external deployment.

---

# AgniVanam | Ooty Hacks PS1

## Run offline

Extract the whole archive. Open index.html in a modern browser. No server, network, credentials or installation required for playback. All synthetic benchmark inputs come from the participant Wind Shift archive. The supplied PDF specifies targets but no exact portal header convention or scoring formula. Check the portal before upload. The benchmark grid has no real-world coordinates.

## Jury demo and interactive tools

Choose Jury demo for an eight-chapter, two-minute tour. It uses Core with no response followed by BLIND02 at checkpoint 30 with seed 7, six units and default wind. Back, Pause, Next and Exit control the presentation. Switching tabs pauses the tour. The timed ending opens the actual completed strategy results. Exit restores the previous scenario configuration and resets its clock.

* Parallel universe pairs unassisted or nearest-first response against risk priority. Orbit on the left and scrub the common timeline. After one scenario ends its final state is held. The single-view dashed sparkline shows the projected replay area and the solid segment tracks progress.
* Intelligence opens the dispatch log, model comparison, input audit, Monte Carlo analysis and printable HTML report. The log records target, distance at selection, estimated travel, actual treated cells and the local contribution to the dispatch score. Resource selection uses local and neighbouring pressure plus a travel penalty. The overall merit is a ranking, not a probability. The model comparison fits standardised logistic baselines using the same features and train/test split as the boosted classifiers.
* Monte Carlo runs 20 consecutive paired seeds from the current configuration. Percentiles use nearest ranks. Save the HTML report after the experiment to include its rows, then print to PDF from your browser if desired. Run node paired.js to reproduce paired-results.csv for BLIND02-30 with seeds 7–26. Risk priority reduced area in 14 pairs with a mean difference of 451.2 ha across all pairs. This is conditional on the reconstructed state and is not a measured real-world effect.
* Blackout shows quality-weighted recent heat. A magenta cell has a same-event conflicting pair within the most recent five steps. Towers are sample symbols, not surveyed installations. Hide 75% applies a fixed per-cell mask (NumPy generator seed 888, retain below 0.25) to those five steps. Earlier evidence and weather remain available. Reconstruct and the future layers use a second set of offline predictions with features recomputed under this mask. Samples resets the experiment. The intermediate 50% fade in the tour is visual only. Dispatch replay and predictions.csv use the original inputs. Uncertainty shows 4p(1-p), an ambiguity index. CAL01 truth can be compared against active probabilities. At the held-out CAL01 step 66, 193 of 728 recently sampled cells remain under the mask and active Brier error increases from 0.06803 to 0.08538.
* Camera presets include the fire front, overhead, low flight, unit tracking and topographic tint. Drone tour includes a decorative helicopter. Scenery adds illustrative cabins and local wind arrows. Light toggles scene lighting. These visuals have no effect on physics or resource capacity. The 3D comparison and guided tour require WebGL. Use a desktop browser with hardware acceleration for the best results.

## Manual demonstration

1. Start with BLIND02 step 30. Open Blackout to see delayed packet coverage, disagreement and expected hectares. Select +60m, switch to 2D and hover a cell. Active, Affected and both horizon layers are fixed checkpoint probabilities. Risk is the changing next-step probability before intervention. Fire shows one simulated realization. Dim mirrored margins are decorative. The outlined square is the simulation. Drag when zoomed.
2. Play, pause and scrub. Watch six units move, treat nearby cells and cool down. Time starts at the checkpoint. Results uses completed counterfactual runs even during playback. At seed 7 the default scenario falls from 2,596 to 1,486 affected hectares and 660 to 500 minutes, while treatment rises from 344 to 347 cells and travel from 68.5 to 82.3 km.
3. Choose Core for ignition C2015. Configure changes policy, fleet size, seed, wind and core ignition. Compare again. Show Intelligence and the blind CSV under Blackout → Packet audit. Discuss failures too, e.g. BLIND01 step 30 where risk priority affects more area.

## Reproduce

From this directory with Python 3.14 and Node 24 run the following. Installation requires cached wheels or connectivity once. Offline outputs are included.

    python -m pip install -r requirements.txt
    python pipeline.py
    node verify.js

pipeline.py generates bundle.js and predictions.csv. engine.js runs the cellular model and dispatch. app.js draws the terrain, controls and reports. verify.js checks unique prediction keys, exported probabilities against the browser bundle, logical bounds, equal initial states, monotone area, speed, cooldown and capacity, and writes benchmark.csv. Each result is deterministic for fixed inputs. Input audit counts blanks before replacing sentinels and removing exact duplicates.

## Data and models

* Core reference terrain is sorted by ID and checked against the 100 m lattice. Convert feet to metres and -999 to missing. Impute by land-cover median. Rock is nonburnable. 4,096 cells represent 4,096 ha. Assume positive y south. Wind from meteorological degrees becomes a vector pointing downwind in m/s. Use nearest station and hourly medians for missing core readings. Core weather changes every six ticks.
* Drop incomplete and duplicate historical transitions. Train logistic regression on fuel density, moisture, signed slope, projected wind and distance. Historical scenario IDs 96 through 119 are held out before refitting. For each burning source and adjacent burnable target, compute slope from height difference and 100 or 141.42 m distance. Add 0.025(T-22) minus 0.009(RH-45) to fitted log odds as an assumed weather adjustment. Risk equals one minus the product of edge survival probabilities. Independent seeded draws indexed by time, source and target are shared across strategies. New cells burn for 3 to 6 steps based on fuel, core ignition for 5, reconstructed active cells for 4. No reignition, spotting or fire-atmosphere feedback.
* Blackout uses scenario_catalog, sensor_sources, checkpoints and both packet tables. For each scenario and cutoff require both arrival and event step at or before cutoff, then deduplicate packet IDs. Normalise percent heat, reject out-of-range values, weight by clipped quality with missing quality 0.5. Count cell-time ranges above 0.4 as conflicts. Weighted pooling softens disagreement but cannot remove systematic bias. Weather uses station medians over six steps, then recent regional and historical available medians. Reject speeds outside 0–35 m/s, invalid directions, temperatures outside -20 to 55 C and humidity outside 0–100%. Persist that field for forward replay to avoid future data. No unseen packets enter a checkpoint.
* Four histogram gradient boosters use terrain, distance from supplied origin, wind alignment, temperature, humidity, heat and observation density. Age bands are 0–4, 5–10, 11–20 and full history. Gaussian spatial pooling at 1.2, 3 and 6 cells supplies heat, hot fraction, support and wind-aligned gradients. Probabilities obey active <= affected and new30 <= new60 <= 1 - affected. CSV uses scenario_id, cutoff_step, cell_id followed by the four truth column names with probabilities in [0,1]. All ten blind checkpoints have 4,096 rows each. New spread excludes cells already affected.
* CAL01 steps 18–54 train the time holdout evaluation at 66. Earlier CAL01 maps are in-sample. Blind predictions refit on all CAL01 labels. A single labelled trajectory limits confidence, especially in sparse areas. The conditional replay starts with active probability at least 0.35, otherwise affected probability at least 0.50. Expected area and thresholded area differ. Blind accuracy is unknown.

| Target | ROC AUC | Average precision | Brier |
|---|---:|---:|---:|
| Historical ignition | .82678 | .55414 | .11301 |
| Burning | .88610 | .44148 | .06803 |
| Affected | .91165 | .95862 | .10859 |
| New 30 min | .81912 | .23626 | .05247 |
| New 60 min | .84089 | .37836 | .07958 |

## Response and evaluation

Units use supplied start cells, speeds, capacities and cooldowns rounded up to ticks. Assume unobstructed straight-line travel and immediate treatment on arrival before the spread draw. One action treats up to capacity active cells within 200 m. Treatment permanently extinguishes the cell. Cooldown represents replenishment. Resource consumption is treated cells, with distance reported separately. There are no road, water volume or safety perimeter inputs.

Unassisted has zero units. Nearest first chooses closest unreserved active targets. Risk priority greedily reserves targets in unit order, valuing outgoing ignition pressure and neighboring active clusters divided by one plus travel time in ticks. For the first six Blackout ticks, outgoing pressure also weights forecast new spread and affected-state variance. Units reconsider destinations each tick. This heuristic has no optimality guarantee.

Area counts every ever-affected cell including treated cells. Extinction is first zero active count including natural burnout. Runs stop at 144 ticks with unresolved fires flagged. Across Core seeds 1–20 with all six units and default wind, arithmetic means are as follows.

| Policy | Affected ha | Extinction min | Treated | Travel km |
|---|---:|---:|---:|---:|
| Nearest first | 18.50 | 80 | 17.05 | 19.30 |
| Risk priority | 14.60 | 71 | 13.85 | 16.50 |

These are simulation results only. The 45 additional checkpoint runs use seed 7. They evaluate interventions on reconstructed states, not hidden truth. This synthetic exercise is unsuitable for emergency dispatch or evacuation guidance.

## 3D demonstration

Open index.html with the extracted files together. Three.js r160 is bundled under its MIT license. The Fire layer starts in 3D when WebGL is available. Drag to orbit, scroll to zoom, Shift-drag to pan and use the crosshair to reset the camera. Switch to 2D for cell inspection. Probability layers support 3D and 2D. Select Fire and 3D to return. The timeline and comparison engine are shared between views.

terrain.js builds a triangulated elevation surface with 1.8x vertical exaggeration, symbolic enlarged trucks, procedural conifers based on fuel density and decorative rocks on nonburnable cells. Truck locations interpolate between discrete results during playback. Flames and wind-driven smoke are illustrative and continue moving while the simulation clock is paused. Water arcs illustrate new treatments during playback and use the acting unit from the dispatch log. They do not model discharge volume. Actual outcomes are computed by engine.js. No additional geographic or operational data is inferred.

## Ooty terrain atlas and GIS exchange

Open atlas.html or select Terrain atlas in the simulator. WebGL is required for this view. The geographic atlas is independent of all synthetic cell IDs. Three.js meshes display a 256 by 256 elevation raster. Coordinates are inverse Web Mercator at pixel centres. Heights are rounded to metres, sampled from the nearest pixel. Slope uses finite differences and approximate ground spacing at 11.4 degrees north. The visual vertical scale does not change slope or elevation exports. This is a small regional extract with no connected live feeds.

Terrain Tiles was accessed on 2026-12-22 from https://registry.opendata.aws/terrain-tiles/ . Mapzen terrain data attribution and underlying sources are listed at https://github.com/tilezen/joerd/blob/master/docs/attribution.md . Source tile https://s3.amazonaws.com/elevation-tiles-prod/terrarium/12/2920/1917.png is included as elevation.png. With Python and Pillow, run python terrain_data.py to regenerate ooty.js.

Import a local NASA FIRMS CSV under 5 MB with latitude, longitude, acq_date (YYYY-MM-DD) and acq_time (UTC HHMM). See https://firms.modaps.eosdis.nasa.gov/download/ . Use standard single-line records. The parser accepts up to 10,000 points inside the tile. Exact duplicate coordinate and UTC combinations are collapsed, even across sensors. Other properties including confidence and sensor identity are not exported. Orange columns denote imported points. Select times in the sidebar to focus on recent records. Export individual locations or all accepted detections as WGS84 GeoJSON. Data stays in page memory and is discarded when leaving the atlas.

The atlas is an exploratory GIS viewer. Detections are not confirmed incidents. The geographic experiment uses proxy fuel and has no validated spread model, dispatch routes or real response capabilities. The simulation cannot be used for operational decisions. Operational deployment would require field validation with the responsible agency, verified inputs, monitoring, access controls, audit trails, incident protocols and independent safety review.

