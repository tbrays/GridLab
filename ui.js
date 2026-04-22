/*
UI control and application flow.

Handles user input, algorithm selection, map generation,
CSV processing and progress feedback.
*/


// ---------- Initialisation ----------

function initMap() {
	updateAlgorithmSections()
	generateMap()
}


// ---------- Algorithm selection ----------

function updateAlgorithmSections() {
	const selected = document.querySelector(
		'input[name="algorithm"]:checked'
	).value

	document.getElementById("perlinSection").style.display =
		selected === "perlin" ? "block" : "none"

	document.getElementById("caSection").style.display =
		selected === "ca" ? "block" : "none"

	document.getElementById("uploadSection").style.display =
		selected === "upload" ? "block" : "none"

	document.getElementById("baseInputs").style.display =
		selected === "upload" ? "none" : "block"

	document.getElementById("generateBtn").style.display =
		selected === "upload" ? "none" : "block"
}


// ---------- Seed control ----------

function setRandomSeed() {
	let seed = Math.floor(random(0, 1000000))
	document.getElementById("seed").value = seed
}


// ---------- State ----------

let grid = null


// ---------- Map generation ----------

function generateMap() {
	const selected = document.querySelector(
		'input[name="algorithm"]:checked'
	).value

	let size = getNumberInput("gridSize", 5, 200, 50)
	let seed = getNumberInput("seed", 0, undefined, 1)

	document.getElementById("gridSize").value = size
	document.getElementById("seed").value = seed

	if (selected === "perlin") {
		let scale = getNumberInput("perlinScale", 0.0001, undefined, 0.08)
		document.getElementById("perlinScale").value = scale

		grid = createPerlinGrid(size, scale, seed)
	}

	if (selected === "ca") {
		let fill = getNumberInput("caFill", 0, 100, 45)
		let steps = getNumberInput("caSteps", 1, undefined, 5)

		document.getElementById("caFill").value = fill
		document.getElementById("caSteps").value = steps

		grid = createCellularAutomataGrid(size, steps, fill, seed)
	}

	if (!grid) return

	let pathResult = findPath(
		grid,
		{ x: 0, y: 0 },
		{ x: size - 1, y: size - 1 }
	)

	renderGrid(grid, pathResult)
	updateMetrics(grid, pathResult)
}


// ---------- CSV input ----------

document
	.getElementById("csvInput")
	.addEventListener("change", handleCSVUpload)

function triggerUpload() {
	document.getElementById("csvInput").click()
}

function handleCSVUpload(event) {
	let file = event.target.files[0]

	if (!file) {
		console.log("No file selected")
		return
	}

	let reader = new FileReader()

	document.getElementById("progressContainer").style.display = "block"
	document.getElementById("csvStatus").innerText = "Processing..."
	setProgress(0)

	reader.onload = function (e) {
		let text = e.target.result
		let configs = parseCSVToConfigs(text)

		processCSVAsync(configs, setProgress, handleCSVComplete)
	}

	reader.readAsText(file)
}


// ---------- CSV completion ----------

function handleCSVComplete(results) {
	let csv = buildResultsCSV(results)
	createDownload(csv)

	document.getElementById("csvStatus").innerText =
		"Processed " + results.length + " rows"

	setTimeout(resetProgressUI, 300)
}

function resetProgressUI() {
	document.getElementById("progressContainer").style.display = "none"
	setProgress(0)
}


// ---------- CSV processing ----------

function processCSVAsync(configs, onProgress, onDone) {
	let results = []
	let i = 0

	function step() {
		if (i >= configs.length) {
			onDone(results)
			return
		}

		let c = configs[i]

		let size = Number(c.size)
		let seed = Number(c.seed)

		let grid = null

		if (c.algorithm === "perlin") {
			let scale = Number(c.scale)
			grid = createPerlinGrid(size, scale, seed)
		}

		if (c.algorithm === "ca") {
			let fill = Number(c.fill)
			let steps = Number(c.steps)
			grid = createCellularAutomataGrid(size, steps, fill, seed)
		}

		if (grid) {
			let result = findPath(
				grid,
				{ x: 0, y: 0 },
				{ x: size - 1, y: size - 1 }
			)

			let openness = calculateOpenness(grid, isWalkable)

			results.push({
				algorithm: c.algorithm,
				size: size,
				seed: seed,

				startX: result.start?.x ?? "",
				startY: result.start?.y ?? "",
				endX: result.end?.x ?? "",
				endY: result.end?.y ?? "",

				openPercent: openness.openPercent,
				solvable: result.solvable,

				pathLength: result.pathLength ?? "",
				pathCost: result.pathCost ?? "",
				complexity: result.complexity
					? result.complexity.total.toFixed(2)
					: ""
			})
		}

		i++

		let progress = Math.floor((i / configs.length) * 100)
		onProgress(progress)

		setTimeout(step, 0)
	}

	step()
}


// ---------- Progress display ----------

function setProgress(value) {
	let bar = document.getElementById("progressBar")
	bar.style.width = value + "%"
	bar.innerText = value + "%"
}


// ---------- CSV parsing ----------

function parseCSVToConfigs(text) {
	let rows = text.trim().split("\n")

	if (rows.length < 2) return []

	let headers = rows[0].split(",")

	let configs = []

	for (let i = 1; i < rows.length; i++) {
		let line = rows[i].trim()

		if (line === "") continue

		let values = line.split(",")
		let obj = {}

		for (let j = 0; j < headers.length; j++) {
			obj[headers[j].trim()] = values[j]?.trim()
		}

		let algorithm = obj.algorithm
		let size = Number(obj.size)

		let validAlgorithm =
			algorithm === "perlin" || algorithm === "ca"

		let validSize =
			!isNaN(size) && size >= 5

		if (validAlgorithm && validSize) {
			configs.push(obj)
		} else {
			console.warn("Skipping invalid row:", obj)
		}
	}

	return configs
}


// ---------- CSV output ----------

function buildResultsCSV(rows) {
	let headers = [
		"algorithm",
		"size",
		"seed",
		"startX",
		"startY",
		"endX",
		"endY",
		"openPercent",
		"solvable",
		"pathLength",
		"pathCost",
		"complexity"
	]

	let lines = [headers.join(",")]

	for (let i = 0; i < rows.length; i++) {
		let r = rows[i]

		lines.push([
			r.algorithm,
			r.size,
			r.seed,
			r.startX,
			r.startY,
			r.endX,
			r.endY,
			r.openPercent,
			r.solvable,
			r.pathLength,
			r.pathCost,
			r.complexity
		].join(","))
	}

	return lines.join("\n")
}


// ---------- File download ----------

function createDownload(csvText) {
	let blob = new Blob([csvText], { type: "text/csv" })
	let url = URL.createObjectURL(blob)

	let link = document.getElementById("downloadLink")
	link.href = url
	link.style.display = "block"
}