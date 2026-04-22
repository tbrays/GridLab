/*
Cellular automata terrain generation.

Creates grid based terrain using iterative smoothing on a binary mask.
Applies post processing to assign terrain types:
- sea and grass from mask
- sand along coastlines
- mountains in dense inland regions
*/

// ---------- Cellular automata generation ----------

function createCellularAutomataGrid(size, steps, fillPercent, seed) {
	let fill = fillPercent / 100

	randomSeed(seed)

	let current = create2dArray(size, 0)

	// initial random state
	for (let y = 0; y < size; y++) {
		for (let x = 0; x < size; x++) {
			current[y][x] = random() < fill ? 1 : 0
		}
	}

	// iterative smoothing
	for (let i = 0; i < steps; i++) {
		let next = create2dArray(size, 0)

		for (let y = 0; y < size; y++) {
			for (let x = 0; x < size; x++) {
				let walls = 0
				let neighbours = getNeighbours(x, y)

				for (let n = 0; n < neighbours.length; n++) {
					let c = neighbours[n]

					if (!inBounds(current, c.x, c.y) || current[c.y][c.x] === 1) {
						walls++
					}
				}

				next[y][x] = walls >= 5 ? 1 : 0
			}
		}

		current = next
	}

	return caMaskToTiles(current)
}


// ---------- Mask to tile conversion ----------

function caMaskToTiles(mask) {
	let size = mask.length
	let grid = create2dArray(size, null)

	for (let y = 0; y < size; y++) {
		for (let x = 0; x < size; x++) {
			grid[y][x] =
				mask[y][x] === 1
					? TILE_BY_NAME.sea
					: TILE_BY_NAME.grass
		}
	}

	applyBeach(grid)
	applyMountains(grid)

	return grid
}


// ---------- Beach generation ----------

function applyBeach(grid) {
	for (let y = 0; y < grid.length; y++) {
		for (let x = 0; x < grid.length; x++) {
			if (grid[y][x] !== TILE_BY_NAME.grass) continue

			let neighbours = getNeighbours(x, y)
			let touchesSea = false

			for (let n = 0; n < neighbours.length; n++) {
				let c = neighbours[n]

				if (
					!inBounds(grid, c.x, c.y) ||
					grid[c.y][c.x] === TILE_BY_NAME.sea
				) {
					touchesSea = true
				}
			}

			if (touchesSea) {
				grid[y][x] = TILE_BY_NAME.sand
			}
		}
	}
}


// ---------- Mountain generation ----------

function applyMountains(grid) {
	let size = grid.length

	for (let y = 0; y < size; y++) {
		for (let x = 0; x < size; x++) {
			if (grid[y][x] !== TILE_BY_NAME.grass) continue

			let neighbours = getNeighbours(x, y)

			let landNeighbours = 0
			let touchesEdgeOrSea = false

			for (let n = 0; n < neighbours.length; n++) {
				let c = neighbours[n]

				if (!inBounds(grid, c.x, c.y)) {
					touchesEdgeOrSea = true
				} else if (grid[c.y][c.x] === TILE_BY_NAME.sea) {
					touchesEdgeOrSea = true
				} else {
					landNeighbours++
				}
			}

			if (
				!touchesEdgeOrSea &&
				landNeighbours >= 6 &&
				random() < 0.08
			) {
				grid[y][x] = TILE_BY_NAME.mountain
			}
		}
	}
}