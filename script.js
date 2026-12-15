document.addEventListener("DOMContentLoaded", function () {

    const form = document.getElementById("treeForm");
    const recordsList = document.getElementById("recordsList");
    const detailsSection = document.getElementById("detailsSection");
    const recordDetails = document.getElementById("recordDetails");
    const search = document.getElementById("search");
    const message = document.getElementById("message");

    const STORAGE_KEY = "treeCareRecords";

    // Get saved records
    function getRecords() {
        try {
            const records = JSON.parse(
                localStorage.getItem(STORAGE_KEY) || "[]"
            );

            return Array.isArray(records) ? records : [];

        } catch (error) {
            return [];
        }
    }

    // Save records
    function saveRecords(records) {
        localStorage.setItem(
            STORAGE_KEY,
            JSON.stringify(records)
        );
    }

    // Generate unique Tree ID
    function generateTreeID(records) {
        let number = 1;
        let id;

        do {
            id = "TREE" + String(number).padStart(4, "0");
            number++;
        } while (records.some(tree => tree.id === id));

        return id;
    }

    // Protect displayed text
    function escapeHTML(value) {
        return String(value).replace(/[&<>"']/g, function (character) {
            return {
                "&": "&amp;",
                "<": "&lt;",
                ">": "&gt;",
                '"': "&quot;",
                "'": "&#039;"
            }[character];
        });
    }

    // Create clearly labelled simulated image
    function simulatedImage() {
        const svg = `
        <svg xmlns="http://www.w3.org/2000/svg"
             width="600" height="350">

            <rect width="600" height="350" fill="#e1f0df"/>

            <text x="300" y="150"
                  text-anchor="middle"
                  font-size="90">🌳</text>

            <text x="300" y="220"
                  text-anchor="middle"
                  font-size="25"
                  fill="#175c38">
                SIMULATED TREE IMAGE
            </text>

            <text x="300" y="260"
                  text-anchor="middle"
                  font-size="17"
                  fill="#526b55">
                Demonstration only - not field evidence
            </text>

        </svg>`;

        return "data:image/svg+xml;charset=utf-8," +
            encodeURIComponent(svg);
    }

    // Read uploaded photograph
    function readImage(file) {
        return new Promise(function (resolve, reject) {

            const reader = new FileReader();

            reader.onload = function () {
                resolve(reader.result);
            };

            reader.onerror = function () {
                reject(new Error("Unable to read image."));
            };

            reader.readAsDataURL(file);
        });
    }

    // Create a demonstration record if no records exist
    function addDemoRecord() {

        const records = getRecords();

        if (records.length === 0) {

            const demoTree = {
                id: "TREE0001",
                species: "Neem",
                latitude: 12.9716,
                longitude: 77.5946,
                locationType: "Simulated",
                health: "Healthy",
                image: simulatedImage(),
                imageType: "Simulated",
                registeredAt: "Demonstration Record"
            };

            records.push(demoTree);
            saveRecords(records);
        }
    }

    // Register a tree
    form.addEventListener("submit", async function (event) {

        event.preventDefault();

        message.textContent = "";

        const species = document.getElementById("species").value.trim();
        const latitude = document.getElementById("latitude").value;
        const longitude = document.getElementById("longitude").value;
        const locationType = document.getElementById("locationType").value;
        const health = document.getElementById("health").value;
        const photo = document.getElementById("photo").files[0];
        const imageType = document.getElementById("imageType").value;

        // Validate fields
        if (!species || latitude === "" || longitude === "" || !health) {
            message.textContent = "Please fill in all required fields.";
            return;
        }

        // Validate coordinates
        if (
            !Number.isFinite(Number(latitude)) ||
            Number(latitude) < -90 ||
            Number(latitude) > 90 ||
            !Number.isFinite(Number(longitude)) ||
            Number(longitude) < -180 ||
            Number(longitude) > 180
        ) {
            message.textContent = "Please enter valid coordinates.";
            return;
        }

        // Validate photograph
        if (photo && !photo.type.startsWith("image/")) {
            message.textContent = "Please upload a valid image.";
            return;
        }

        if (photo && photo.size > 2 * 1024 * 1024) {
            message.textContent = "Image must be smaller than 2 MB.";
            return;
        }

        if (!photo && imageType === "Real") {
            message.textContent =
                "Please upload a real photograph or select Simulated image.";
            return;
        }

        if (photo && imageType === "Simulated") {
            message.textContent =
                "You uploaded a photograph. Select Real photograph.";
            return;
        }

        try {

            const records = getRecords();

            const treeID = generateTreeID(records);

            let imageData = simulatedImage();

            if (photo) {
                imageData = await readImage(photo);
            }

            const newTree = {
                id: treeID,
                species: species,
                latitude: Number(latitude),
                longitude: Number(longitude),
                locationType: locationType,
                health: health,
                image: imageData,
                imageType: photo ? "Real" : "Simulated",
                registeredAt: new Date().toLocaleString()
            };

            records.push(newTree);

            saveRecords(records);

            message.textContent =
                "Tree registered successfully! Tree ID: " + treeID;

            form.reset();

            displayRecords();

            showRecord(treeID);

        } catch (error) {

            message.textContent =
                "Unable to save the record. Please try a smaller image.";

        }
    });

    // Display saved records
    function displayRecords() {

        const records = getRecords();

        const keyword = search.value.trim().toUpperCase();

        const filteredRecords = records.filter(function (tree) {
            return tree.id.toUpperCase().includes(keyword);
        });

        recordsList.innerHTML = "";

        if (filteredRecords.length === 0) {
            recordsList.innerHTML =
                "<p>No matching tree records found.</p>";
            return;
        }

        filteredRecords.forEach(function (tree) {

            const card = document.createElement("div");

            card.className = "record-card";

            card.innerHTML = `
                <div>
                    <strong>${escapeHTML(tree.id)}</strong>
                    <p>${escapeHTML(tree.species)}</p>
                    <span class="status">
                        ${escapeHTML(tree.health)}
                    </span>
                </div>

                <button type="button"
                        data-tree-id="${escapeHTML(tree.id)}">
                    View Record
                </button>
            `;

            recordsList.appendChild(card);
        });
    }

    // Display complete details of selected tree
    function showRecord(treeID) {

        const records = getRecords();

        const tree = records.find(function (item) {
            return item.id === treeID;
        });

        if (!tree) {
            return;
        }

        detailsSection.hidden = false;

        const locationLabel =
            tree.locationType === "Real"
                ? "Real Field Observation"
                : "SIMULATED LOCATION - Demonstration Only";

        const imageLabel =
            tree.imageType === "Real"
                ? "Real Photograph"
                : "SIMULATED IMAGE - Not Field Evidence";

        const locationClass =
            tree.locationType === "Real" ? "" : "simulated";

        const imageClass =
            tree.imageType === "Real" ? "" : "simulated";

        recordDetails.innerHTML = `

            <div class="record-details">

                <h3>${escapeHTML(tree.id)}</h3>

                <img class="record-image"
                     src="${escapeHTML(tree.image)}"
                     alt="${escapeHTML(imageLabel)}">

                <p><strong>Tree ID:</strong>
                    ${escapeHTML(tree.id)}
                </p>

                <p><strong>Species:</strong>
                    ${escapeHTML(tree.species)}
                </p>

                <p><strong>Latitude:</strong>
                    ${escapeHTML(tree.latitude)}
                </p>

                <p><strong>Longitude:</strong>
                    ${escapeHTML(tree.longitude)}
                </p>

                <p><strong>Location Status:</strong>
                    <span class="status ${locationClass}">
                        ${escapeHTML(locationLabel)}
                    </span>
                </p>

                <p><strong>Initial Health:</strong>
                    ${escapeHTML(tree.health)}
                </p>

                <p><strong>Image Status:</strong>
                    <span class="status ${imageClass}">
                        ${escapeHTML(imageLabel)}
                    </span>
                </p>

                <p><strong>Registered On:</strong>
                    ${escapeHTML(tree.registeredAt)}
                </p>

            </div>
        `;

        detailsSection.scrollIntoView({
            behavior: "smooth",
            block: "start"
        });
    }

    // Search using Tree ID
    search.addEventListener("input", displayRecords);

    // Open selected record
    recordsList.addEventListener("click", function (event) {

        const button = event.target.closest("button[data-tree-id]");

        if (button) {
            showRecord(button.dataset.treeId);
        }
    });

    // Load demonstration and saved records
    addDemoRecord();

    displayRecords();

});
