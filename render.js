/*
Rendering and visualisation.

Initialises the canvas, handles resizing, and draws the terrain grid.
Renders path, start and end markers on top of the terrain.
*/


// ---------- Canvas setup ----------

function setup() {
	const mapDiv = document.getElementById("map")
	const size = mapDiv.clientWidth

	const canvas = createCanvas(size, size)
	canvas.parent("map")
}


// ---------- Resize handling ----------

function windowResized() {
	const mapDiv = document.getElementById("map")
	const size = mapDiv.clientWidth

	resizeCanvas(size, size)

	if (grid) {
		renderGrid(grid)
	}
}


// ---------- Grid rendering ----------

function renderGrid(grid, pathResult) {
	if (!grid) return

	const cellSize = width / grid.length

	background(255)

	// Terrain
	for (let y = 0; y < grid.length; y++) {
		for (let x = 0; x < grid[y].length; x++) {
			let tile = grid[y][x]

			if (tile.name === "sea") fill(0, 100, 200)
			else if (tile.name === "sand") fill(220, 200, 120)
			else if (tile.name === "grass") fill(0, 150, 0)
			else fill(200)

			noStroke()
			rect(x * cellSize, y * cellSize, cellSize, cellSize)
		}
	}

	// Path
	if (pathResult && pathResult.path.length > 0) {
		let path = pathResult.path

		fill(100, 255, 100)
		noStroke()

		for (let i = 0; i < path.length; i++) {
			let p = path[i]

			rect(
				p.x * cellSize + cellSize * 0.25,
				p.y * cellSize + cellSize * 0.25,
				cellSize * 0.5,
				cellSize * 0.5
			)
		}

		let start = path[0]
		let end = path[path.length - 1]

		fill(0, 255, 0)
		rect(start.x * cellSize, start.y * cellSize, cellSize, cellSize)

		fill(255, 0, 0)
		rect(end.x * cellSize, end.y * cellSize, cellSize, cellSize)
	}
}