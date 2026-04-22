/*
Shared utilities and core data structures.

Defines tile types, grid helpers, neighbour logic and validation.
Supports terrain generation and pathfinding modules.
*/


// ---------- Tile definitions ----------

const TILES = [
	{ name: "sea", walkable: false, cost: Infinity },
	{ name: "sand", walkable: true, cost: 3 },
	{ name: "grass", walkable: true, cost: 1 },
	{ name: "mountain", walkable: true, cost: 8 }
]

const TILE_BY_NAME = {}

for (let i = 0; i < TILES.length; i++) {
	let tile = TILES[i]
	TILE_BY_NAME[tile.name] = tile
}


// ---------- Tile logic ----------

function isWalkable(tile) {
	return tile.walkable === true
}


// ---------- Grid helpers ----------

function create2dArray(size, fillValue) {
	let rows = []

	for (let y = 0; y < size; y++) {
		let row = []

		for (let x = 0; x < size; x++) {
			row.push(fillValue)
		}

		rows.push(row)
	}

	return rows
}

function inBounds(grid, x, y) {
	return y >= 0 && y < grid.length && x >= 0 && x < grid.length
}


// ---------- Neighbour lookup ----------

function getNeighbours(x, y) {
	return [
		{ x: x - 1, y: y - 1 },
		{ x: x, y: y - 1 },
		{ x: x + 1, y: y - 1 },
		{ x: x - 1, y: y },
		{ x: x + 1, y: y },
		{ x: x - 1, y: y + 1 },
		{ x: x, y: y + 1 },
		{ x: x + 1, y: y + 1 }
	]
}

function getPathNeighbours(x, y) {
	return [
		{ x: x + 1, y: y },
		{ x: x - 1, y: y },
		{ x: x, y: y + 1 },
		{ x: x, y: y - 1 }
	]
}


// ---------- Start and end helpers ----------

function findNearestWalkable(grid, start) {
	let size = grid.length

	let visited = create2dArray(size, false)
	let queue = [start]

	visited[start.y][start.x] = true

	for (let i = 0; i < queue.length; i++) {
		let current = queue[i]

		let tile = grid[current.y][current.x]
		if (isWalkable(tile)) return current

		let neighbours = getPathNeighbours(current.x, current.y)

		for (let n = 0; n < neighbours.length; n++) {
			let c = neighbours[n]

			if (!inBounds(grid, c.x, c.y)) continue
			if (visited[c.y][c.x]) continue

			visited[c.y][c.x] = true
			queue.push(c)
		}
	}

	return null
}


// ---------- Input validation ----------

function getNumberInput(id, min, max, fallback) {
	let value = Number(document.getElementById(id).value)

	if (isNaN(value)) return fallback

	if (min !== undefined && value < min) return min
	if (max !== undefined && value > max) return max

	return value
}