/*
Perlin noise terrain generation.

Creates smooth terrain by sampling a noise field and mapping values
to discrete tile types using threshold ranges.
*/


// ---------- Threshold mapping ----------

const PERLIN_THRESHOLDS = [
	{ name: "sea", threshold: 0.35 },
	{ name: "sand", threshold: 0.45 },
	{ name: "grass", threshold: 0.75 },
	{ name: "mountain", threshold: 1.0 }
]


// ---------- Value to tile mapping ----------

function pickTileFromThreshold(value) {
	for (let i = 0; i < PERLIN_THRESHOLDS.length; i++) {
		if (value < PERLIN_THRESHOLDS[i].threshold) {
			return TILE_BY_NAME[PERLIN_THRESHOLDS[i].name]
		}
	}

	return TILE_BY_NAME.mountain
}


// ---------- Perlin grid generation ----------

function createPerlinGrid(size, scale, seed) {
	noiseSeed(seed)

	let grid = []

	for (let y = 0; y < size; y++) {
		let row = []

		for (let x = 0; x < size; x++) {
			let value = noise(x * scale, y * scale)

			row.push(pickTileFromThreshold(value))
		}

		grid.push(row)
	}

	return grid
}