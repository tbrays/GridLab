/*
Terrain metrics and pathfinding.

Calculates grid level statistics, tile distribution and path properties.
Includes Dijkstra pathfinding and derived complexity metrics.
Updates UI with computed values.
*/


// ---------- Metrics update ----------

function updateMetrics(grid, pathResult) {
	if (!grid) return

	const openness = calculateOpenness(grid, isWalkable)
	displayOpenness(openness)

	const tileCounts = calculateTileCounts(grid)
	displayTileCounts(tileCounts)

	if (pathResult) {
		displayPathMetrics(pathResult)
	}
}


// ---------- Openness calculation ----------

function calculateOpenness(grid, isWalkable) {
	let openCells = 0
	let size = grid.length
	let totalCells = size * size

	for (let y = 0; y < size; y++) {
		for (let x = 0; x < size; x++) {
			if (isWalkable(grid[y][x])) openCells++
		}
	}

	let blockedCells = totalCells - openCells

	return {
		size: size,
		totalCells: totalCells,
		openCells: openCells,
		blockedCells: blockedCells,
		openPercent: Math.round((openCells / totalCells) * 100),
		blockedPercent: Math.round((blockedCells / totalCells) * 100)
	}
}


// ---------- Tile count calculation ----------

function calculateTileCounts(grid) {
	let counts = {
		sea: 0,
		sand: 0,
		grass: 0,
		mountain: 0
	}

	let size = grid.length
	let totalCells = size * size

	for (let y = 0; y < size; y++) {
		for (let x = 0; x < size; x++) {
			let name = grid[y][x].name
			if (counts[name] !== undefined) counts[name]++
		}
	}

	return {
		sea: counts.sea,
		sand: counts.sand,
		grass: counts.grass,
		mountain: counts.mountain,

		seaPercent: Math.round((counts.sea / totalCells) * 100),
		sandPercent: Math.round((counts.sand / totalCells) * 100),
		grassPercent: Math.round((counts.grass / totalCells) * 100),
		mountainPercent: Math.round((counts.mountain / totalCells) * 100)
	}
}


// ---------- Pathfinding entry ----------

function findPath(grid, start, end) {
	let validStart = findNearestWalkable(grid, start)
	let validEnd = findNearestWalkable(grid, end)

	if (!validStart || !validEnd) {
		return { solvable: false, path: [] }
	}

	return dijkstraShortestPath(grid, validStart, validEnd, isWalkable)
}


// ---------- Dijkstra pathfinding ----------

function dijkstraShortestPath(grid, start, end, isWalkable) {
	let size = grid.length

	let costs = create2dArray(size, Infinity)
	let parents = create2dArray(size, null)
	let visited = create2dArray(size, false)

	costs[start.y][start.x] = 0

	let open = [{ x: start.x, y: start.y }]

	while (open.length > 0) {
		open.sort((a, b) => costs[a.y][a.x] - costs[b.y][b.x])

		let current = open.shift()

		if (visited[current.y][current.x]) continue
		visited[current.y][current.x] = true

		if (current.x === end.x && current.y === end.y) {
			let path = reconstructPath(parents, start, end)

			let result = {
				solvable: true,
				path: path,
				start: path[0],
				end: path[path.length - 1],
				pathCost: costs[current.y][current.x],
				pathLength: path.length - 1
			}

			result.complexity = calculatePathComplexity(
				result.start,
				result.end,
				result.path,
				result.pathCost
			)

			return result
		}

		let neighbours = getPathNeighbours(current.x, current.y)

		for (let i = 0; i < neighbours.length; i++) {
			let n = neighbours[i]

			if (!inBounds(grid, n.x, n.y)) continue

			let tile = grid[n.y][n.x]
			if (!isWalkable(tile)) continue

			let newCost = costs[current.y][current.x] + tile.cost

			if (newCost < costs[n.y][n.x]) {
				costs[n.y][n.x] = newCost
				parents[n.y][n.x] = current
				open.push(n)
			}
		}
	}

	return {
		solvable: false,
		path: [],
		start: start,
		end: end,
		pathCost: null,
		pathLength: null,
		complexity: null
	}
}


// ---------- Path reconstruction ----------

function reconstructPath(parents, start, end) {
	let path = []
	let current = end

	while (current) {
		path.push(current)

		if (current.x === start.x && current.y === start.y) {
			return path.reverse()
		}

		current = parents[current.y][current.x]
	}

	return []
}


// ---------- Path complexity ----------

function calculatePathComplexity(start, end, path, pathCost) {
	if (!path || path.length < 2) return null

	let steps = path.length - 1

	let manhattan =
		Math.abs(start.x - end.x) +
		Math.abs(start.y - end.y)

	if (manhattan === 0) {
		return { detour: 1, turns: 0, roughness: 1, total: 2 }
	}

	let detour = steps / manhattan

	let turns = 0

	if (path.length >= 3) {
		let prevDx = path[1].x - path[0].x
		let prevDy = path[1].y - path[0].y

		for (let i = 2; i < path.length; i++) {
			let dx = path[i].x - path[i - 1].x
			let dy = path[i].y - path[i - 1].y

			if (dx !== prevDx || dy !== prevDy) turns++

			prevDx = dx
			prevDy = dy
		}
	}

	let turnRate = turns / Math.max(1, steps - 1)

	let avgCost = pathCost / steps
	let roughness = avgCost / TILE_BY_NAME.grass.cost

	return {
		detour: detour,
		turns: turnRate,
		roughness: roughness,
		total: detour + turnRate + roughness
	}
}


// ---------- UI display ----------

function displayOpenness(stats) {
	document.getElementById("openPercent").innerText =
		stats.openPercent + "%"

	document.getElementById("blockedPercent").innerText =
		stats.blockedPercent + "%"

	document.getElementById("gridSizeText").innerText =
		`Size: ${stats.size} x ${stats.size}`

	document.getElementById("totalCellsText").innerText =
		`Total cells: ${stats.totalCells}`

	document.getElementById("openCellsText").innerText =
		`Open cells: ${stats.openCells}`

	document.getElementById("blockedCellsText").innerText =
		`Blocked cells: ${stats.blockedCells}`
}


// ---------- Tile display ----------

function displayTileCounts(stats) {
	document.getElementById("seaText").innerText =
		`Sea: ${stats.sea} (${stats.seaPercent}%)`

	document.getElementById("sandText").innerText =
		`Sand: ${stats.sand} (${stats.sandPercent}%)`

	document.getElementById("grassText").innerText =
		`Grass: ${stats.grass} (${stats.grassPercent}%)`

	document.getElementById("mountainText").innerText =
		`Mountain: ${stats.mountain} (${stats.mountainPercent}%)`
}


// ---------- Path display ----------

function displayPathMetrics(result) {
	let badge = document.getElementById("solvableBadge")

	if (!result || !result.solvable) {
		badge.innerText = "Unsolvable"
		badge.className = "w3-tag w3-small w3-red w3-round"

		document.getElementById("pathMessageText").innerText =
			"No valid path found"

		document.getElementById("pathStartText").innerText = ""
		document.getElementById("pathEndText").innerText = ""
		document.getElementById("pathStepsText").innerText = ""
		document.getElementById("pathCostText").innerText = ""
		document.getElementById("pathDetourText").innerText = ""
		document.getElementById("pathTurnText").innerText = ""
		document.getElementById("pathRoughnessText").innerText = ""
		document.getElementById("pathTotalText").innerText = ""

		return
	}

	document.getElementById("pathMessageText").innerText = ""

	badge.innerText = "Solvable"
	badge.className = "w3-tag w3-small w3-teal w3-round"

	document.getElementById("pathStartText").innerText =
		`Start: (${result.start.x}, ${result.start.y})`

	document.getElementById("pathEndText").innerText =
		`End: (${result.end.x}, ${result.end.y})`

	document.getElementById("pathStepsText").innerText =
		`Steps: ${result.pathLength}`

	document.getElementById("pathCostText").innerText =
		`Cost: ${result.pathCost}`

	let c = result.complexity

	document.getElementById("pathDetourText").innerText =
		`Detour: ${c.detour.toFixed(2)}`

	document.getElementById("pathTurnText").innerText =
		`Turns: ${c.turns.toFixed(2)}`

	document.getElementById("pathRoughnessText").innerText =
		`Roughness: ${c.roughness.toFixed(2)}`

	document.getElementById("pathTotalText").innerText =
		`Complexity: ${c.total.toFixed(2)}`
}