let combinationResult = null;
// =====================================
// KICKDLE - CONNECTIONS
// =====================================
let allGroups = [];
const grid = document.getElementById("players-grid");
const mistakesElement = document.getElementById("mistakes");
const groupsFoundElement = document.getElementById("groups-found");
const messageElement = document.getElementById("game-message");
const solvedGroupsElement = document.getElementById("solved-groups");

const submitButton = document.getElementById("submit-button");
const shuffleButton = document.getElementById("shuffle-button");
const deselectButton = document.getElementById("deselect-button");

document.getElementById("year").textContent = new Date().getFullYear();

let puzzleDate = null;
let players = [];
let selectedPlayers = [];
let foundGroups = [];
let mistakes = 0;
let gameOver = false;

// Mode archive
const urlParams = new URLSearchParams(window.location.search);
const archiveDate = urlParams.get("date");
const isArchiveMode = /^\d{4}-\d{2}-\d{2}$/.test(archiveDate || "");
// Masquer les statistiques pendant une partie en archive
if (isArchiveMode) {
    document.getElementById("statistics-section")?.style.setProperty("display", "none");
}

// Identifiant anonyme conservé dans le navigateur
function getAnonymousPlayerId() {
    let playerId = localStorage.getItem("kickdle_player_id");

    if (!playerId) {
        playerId = crypto.randomUUID();
        localStorage.setItem("kickdle_player_id", playerId);
    }

    return playerId;
}


// Mélanger un tableau
function shuffleArray(array) {
    return [...array].sort(() => Math.random() - 0.5);
}


// Charger la grille du jour

// Charger la grille et restaurer la progression
let cachedDailyPuzzle = null;

async function loadPuzzle() {
    try {
        messageElement.textContent = "";
        grid.innerHTML = "<p>Loading puzzle...</p>";

        let puzzle = null;

        // 1. Récupérer le puzzle
        if (isArchiveMode) {

            const { data, error } = await supabaseClient.rpc(
                "get_connections_archived_puzzle",
                {
                    p_puzzle_date: archiveDate
                }
            );

            if (error) throw error;

            if (!data || !data.success) {
                grid.innerHTML = currentLanguage === "fr"
                    ? "<p>Archive introuvable pour cette date.</p>"
                    : "<p>Archive not found for this date.</p>";
                return;
            }

            puzzle = data;

        } else {

            puzzle = cachedDailyPuzzle;

            if (!puzzle) {
                const { data, error } = await supabaseClient.rpc(
                    "get_connections_daily_puzzle"
                );

                if (error) throw error;

                if (!data || data.length === 0) {
                    grid.innerHTML = "<p>No puzzle available today.</p>";
                    return;
                }

                puzzle = data[0];
                cachedDailyPuzzle = puzzle;
            }
        }

        puzzleDate = puzzle.puzzle_date;

        // 2. Récupérer la progression du joueur
        const { data: progress, error: progressError } =
            await supabaseClient.rpc(
                "get_connections_progress",
                {
                    p_player_id: getAnonymousPlayerId(),
                    p_puzzle_date: puzzleDate
                }
            );

        if (progressError) throw progressError;

        // 3. Restaurer les erreurs et les groupes trouvés
        mistakes = progress.mistakes || 0;
        foundGroups = progress.found_groups || [];

        const solvedGroups = progress.groups || [];
        allGroups = progress.all_groups || [];

        // 4. Réafficher les groupes déjà trouvés
        solvedGroupsElement.innerHTML = "";

        solvedGroups.forEach(group => {
            showSolvedGroup(group);
        });

        // 5. Retirer de la grille les joueurs déjà utilisés
        const solvedPlayerIds = solvedGroups.flatMap(group =>
            group.players.map(player => Number(player.player_id))
        );

        players = shuffleArray(
            puzzle.grid_players.filter(player =>
                !solvedPlayerIds.includes(Number(player.player_id))
            )
        );

        // 6. Vérifier si la partie est terminée
        gameOver = mistakes >= 3 || foundGroups.length === 4;

        if (gameOver) {
            revealMissingGroups();
        }

        if (foundGroups.length === 4) {
            messageElement.textContent = currentLanguage === "fr"
                ? "🏆 Félicitations ! Tu as trouvé les quatre groupes !"
                : "🏆 Congratulations! You found all four groups!";

            messageElement.className = "game-message victory-banner";

        } else if (mistakes >= 3) {
            messageElement.textContent = currentLanguage === "fr"
                ? "😕 Partie terminée ! Tu n'as plus d'essais."
                : "😕 Game over! No more attempts.";

            messageElement.className = "game-message defeat-banner";
        }

        // 7. Afficher la partie restaurée
        renderPlayers();

    } catch (error) {
        console.error("Error loading puzzle:", error);
        grid.innerHTML = currentLanguage === "fr"
            ? "<p>Impossible de charger le puzzle.</p>"
            : "<p>Unable to load the puzzle.</p>";
    }
}




// Afficher les joueurs
// Afficher les joueurs
function renderPlayers() {
    grid.innerHTML = "";

    // Si la partie est terminée, ne plus afficher les joueurs
    if (gameOver) {
        updateInterface();
        return;
    }

    players.forEach(player => {
        const button = document.createElement("button");

        button.className = "player-card";
        button.type = "button";

        if (selectedPlayers.includes(Number(player.player_id))) {
            button.classList.add("selected");
        }

        if (player.photo_url) {
            const image = document.createElement("img");
            image.src = player.photo_url;
            image.alt = "";
            image.loading = "lazy";
            button.appendChild(image);
        }

        const name = document.createElement("span");
        name.textContent = player.player_name;

        button.appendChild(name);

        button.addEventListener("click", () => {
            togglePlayer(Number(player.player_id));
        });

        grid.appendChild(button);
    });

    updateInterface();
}


// Sélectionner ou désélectionner un joueur
function togglePlayer(playerId) {
    if (gameOver) return;

    if (selectedPlayers.includes(playerId)) {
        selectedPlayers = selectedPlayers.filter(id => id !== playerId);
    } else {
        if (selectedPlayers.length >= 4) return;

        selectedPlayers.push(playerId);
    }

    renderPlayers();
}


// Mettre à jour les éléments de l'interface

function updateInterface() {
    // Afficher les 3 cœurs
    mistakesElement.innerHTML = "";

    for (let i = 0; i < 3; i++) {
        const heart = document.createElement("span");

        heart.className = i < mistakes ? "heart lost" : "heart";
        heart.textContent = "♥";

        mistakesElement.appendChild(heart);
    }

    groupsFoundElement.textContent = `${foundGroups.length} / 4`;

    submitButton.disabled =
        selectedPlayers.length !== 4 || gameOver;
}



// Mélanger les joueurs
shuffleButton.addEventListener("click", () => {
    if (gameOver) return;

    players = shuffleArray(players);
    renderPlayers();
});


// Tout désélectionner
deselectButton.addEventListener("click", () => {
    if (gameOver) return;

    selectedPlayers = [];
    renderPlayers();
});


// Valider une combinaison
submitButton.addEventListener("click", submitAnswer);

async function submitAnswer() {
    if (selectedPlayers.length !== 4 || gameOver) return;

    submitButton.disabled = true;
combinationResult = null;
    // Effacer l'ancien message
    messageElement.textContent = "";
    messageElement.className = "game-message";

    try {
        const { data, error } = await supabaseClient.rpc(
            "submit_connections_answer",
            {
                p_player_id: getAnonymousPlayerId(),
                p_puzzle_date: puzzleDate,
                p_selected_player_ids: selectedPlayers
            }
        );

        if (error) throw error;

        if (data.already_found) {
            messageElement.textContent = currentLanguage === "fr"
                ? "Ce groupe a déjà été trouvé."
                : "This group has already been found.";

            messageElement.className = "game-message wrong-combination";
            selectedPlayers = [];
            renderPlayers();
            return;
        }

        if (data.already_used_players) {
            messageElement.textContent = currentLanguage === "fr"
                ? "Certains joueurs ont déjà été utilisés."
                : "Some players have already been used.";

            messageElement.className = "game-message wrong-combination";
            selectedPlayers = [];
            renderPlayers();
            return;
        }

        mistakes = data.mistakes;
        foundGroups = data.found_groups || [];

        if (data.correct) {
            const group = data.group;

            showSolvedGroup(group);

            const solvedIds = group.players.map(
                player => Number(player.player_id)
            );

            players = players.filter(
                player => !solvedIds.includes(Number(player.player_id))
            );
combinationResult = "correct";
            messageElement.textContent = currentLanguage === "fr"
                ? "✓ Bonne combinaison !"
                : "✓ Correct combination!";

            messageElement.className = "game-message correct-combination";
            selectedPlayers = [];

            if (data.completed) {
                gameOver = true;

                messageElement.textContent =
                    currentLanguage === "fr"
                        ? "🏆 Félicitations ! Tu as trouvé les quatre groupes !"
                        : "🏆 Congratulations! You found all four groups!";

                messageElement.className = "game-message victory-banner";

                allGroups = data.all_groups || [];
                revealMissingGroups();
                if (!isArchiveMode) {
    await loadResultsDistribution();
}
            }

        } else {
            selectedPlayers = [];
combinationResult = "wrong";
            messageElement.textContent = currentLanguage === "fr"
                ? "✕ Mauvaise combinaison !"
                : "✕ Wrong combination!";

            messageElement.className = "game-message wrong-combination";

            if (data.game_over) {
    gameOver = true;

    messageElement.textContent =
        currentLanguage === "fr"
            ? "😕 Partie terminée ! Tu n'as plus d'essais."
            : "😕 Game over! No more attempts.";

    messageElement.className = "game-message defeat-banner";

    // Récupérer les quatre groupes renvoyés par Supabase
    allGroups = data.all_groups || [];

    // Afficher les groupes trouvés et non trouvés
    revealMissingGroups();

    if (!isArchiveMode) {
    await loadResultsDistribution();
}
}
        }

        renderPlayers();

    } catch (error) {
        console.error("Error submitting answer:", error);

        messageElement.textContent = currentLanguage === "fr"
            ? "Une erreur est survenue. Réessaie."
            : "An error occurred. Please try again.";

        messageElement.className = "game-message wrong-combination";
        submitButton.disabled = false;
    }
}


// Afficher un groupe trouvé

function showSolvedGroup(group) {
    const card = document.createElement("div");
    card.className = "solved-group";

    const title = document.createElement("strong");
    title.textContent = group.answer;

    const names = document.createElement("span");
    names.textContent = group.players
        .map(player => player.player_name)
        .join(" · ");

    const status = document.createElement("small");
    status.textContent = currentLanguage === "fr" ? "Trouvé" : "Found";

    card.appendChild(title);
    card.appendChild(names);
    card.appendChild(status);

    solvedGroupsElement.appendChild(card);
}


function revealMissingGroups() {
    solvedGroupsElement.innerHTML = "";

    allGroups.forEach((group, index) => {
        const card = document.createElement("div");

        const alreadyFound = foundGroups.includes(index);

        card.className = alreadyFound
            ? "solved-group"
            : "solved-group revealed-group";

        const title = document.createElement("strong");
        title.textContent = group.answer;

        const names = document.createElement("span");
        names.textContent = group.players
            .map(player => player.player_name)
            .join(" · ");

        const status = document.createElement("small");
        status.textContent = alreadyFound
            ? (currentLanguage === "fr" ? "Trouvé" : "Found")
            : (currentLanguage === "fr" ? "Non trouvé" : "Not found");

        card.appendChild(title);
        card.appendChild(names);
        card.appendChild(status);

        solvedGroupsElement.appendChild(card);
    });
}


// Démarrer le jeu
loadPuzzle();



// =====================================
// LANGUAGE SWITCH
// =====================================

const languageButton = document.getElementById("language-switch");

let currentLanguage = localStorage.getItem("kickdle-language") || "en";

const translations = {
    en: {
        eyebrow: "DAILY GAME",
        subtitle: "Find the four hidden groups of football players.",
        instructions: "Find four groups of four players sharing something in common.",
        mistakesInfo: "You have 3 mistakes allowed.",
        errors: "Lives remaining",
        groupsFound: "Groups found",
        shuffle: "Shuffle",
        deselect: "Deselect all",
        submit: "Submit",
        home: "Home",
        archive: "Archive",
        chartTitle: "Today's results",
        chartDescription: "Distribution of completed games",
        chartNoResults: "No completed games yet.",
        victory0: "Victory · 0 mistakes",
        victory1: "Victory · 1 mistake",
        victory2: "Victory · 2 mistakes",
        defeats: "Defeat · 3 mistakes"
    },
    fr: {
        eyebrow: "JEU QUOTIDIEN",
        subtitle: "Trouvez les quatre groupes cachés de joueurs de football.",
        instructions: "Trouvez quatre groupes de quatre joueurs ayant un point commun.",
        mistakesInfo: "Vous avez droit à 3 erreurs.",
        errors: "Vies restantes",
        groupsFound: "Groupes trouvés",
        shuffle: "Mélanger",
        deselect: "Tout désélectionner",
        submit: "Valider",
        home: "Accueil",
        archive: "Archives",
        chartTitle: "Résultats du jour",
        chartDescription: "Répartition des parties terminées",
        chartNoResults: "Aucune partie terminée pour le moment.",
        victory0: "Victoire · 0 erreur",
        victory1: "Victoire · 1 erreur",
        victory2: "Victoire · 2 erreurs",
        defeats: "Défaite · 3 erreurs"
    }
};

function updateLanguage() {
    const t = translations[currentLanguage];


    document.documentElement.lang = currentLanguage;

    document.querySelector(".connections-heading .eyebrow").textContent = t.eyebrow;
    document.querySelector(".connections-heading > p:last-child").textContent = t.subtitle;
    document.querySelector(".game-instructions p:first-child").textContent = t.instructions;
    document.querySelector(".game-instructions p:last-child").innerHTML =
        currentLanguage === "fr"
            ? "Vous avez droit à <strong>3 erreurs</strong>."
            : "You have <strong>3 mistakes</strong> allowed.";

    document.querySelector(".game-status div:first-child span").textContent = t.errors;
    document.querySelector(".game-status div:last-child span").textContent = t.groupsFound;

    shuffleButton.textContent = t.shuffle;
    deselectButton.textContent = t.deselect;
    submitButton.textContent = t.submit;

    document.querySelector("nav a:first-child").textContent = t.home;
    document.querySelector("nav a:last-child").textContent = t.archive;
// Traduction du message de fin de partie
if (gameOver) {
    if (foundGroups.length === 4) {
        messageElement.textContent = currentLanguage === "fr"
            ? "Félicitations ! Tu as trouvé les quatre groupes !"
            : "Congratulations! You found all four groups!";
    } else {
        messageElement.textContent = currentLanguage === "fr"
            ? "Partie terminée ! Tu n'as plus d'essais."
            : "Game over! No more attempts.";
    }

    // Traduction des statuts des groupes
    revealMissingGroups();
}// Traduction du dernier résultat
if (!gameOver && combinationResult === "correct") {
    messageElement.textContent = currentLanguage === "fr"
        ? "✓ Bonne combinaison !"
        : "✓ Correct combination!";

    messageElement.className = "game-message correct-combination";

} else if (!gameOver && combinationResult === "wrong") {
    messageElement.textContent = currentLanguage === "fr"
        ? "✕ Mauvaise combinaison !"
        : "✕ Wrong combination!";

    messageElement.className = "game-message wrong-combination";
}
    languageButton.textContent = currentLanguage.toUpperCase();
}

languageButton.addEventListener("click", () => {
    currentLanguage = currentLanguage === "en" ? "fr" : "en";

    localStorage.setItem("kickdle-language", currentLanguage);

    updateLanguage();
    renderResultsDistribution();
});

updateLanguage();

let cachedResultsDistribution = null;

// Récupérer les statistiques depuis Supabase
async function loadResultsDistribution() {
    const today = new Date().toLocaleDateString("en-CA", {
        timeZone: "Europe/Paris"
    });

    const { data, error } = await supabaseClient.rpc(
        "get_connections_results_distribution",
        { p_puzzle_date: today }
    );

    if (error) {
        console.error("Erreur statistiques :", error);
        return;
    }

    // Conserver les données en mémoire
    cachedResultsDistribution = data;

    // Afficher le graphique
    renderResultsDistribution();
}


// Afficher les statistiques sans appeler Supabase
function renderResultsDistribution() {
    const chart = document.getElementById("results-chart");

    // Aucune donnée disponible
    if (!cachedResultsDistribution) return;

    const data = cachedResultsDistribution;
    const language = translations[currentLanguage];

    document.getElementById("chart-title").textContent =
        language.chartTitle;

    document.getElementById("chart-description").textContent =
        language.chartDescription;

    if (data.total === 0) {
        chart.textContent = language.chartNoResults;
        return;
    }

    const categories = [
        { key: "victory_0", label: language.victory0 },
        { key: "victory_1", label: language.victory1 },
        { key: "victory_2", label: language.victory2 },
        { key: "defeats", label: language.defeats }
    ];

    chart.innerHTML = categories.map(category => {
        const percentage = data.percentages[category.key] ?? 0;
        const count = data[category.key];

        return `
            <div class="chart-row">
                <span class="chart-label">${category.label}</span>

                <div class="chart-bar-background">
                    <div
                        class="chart-bar"
                        style="width: ${percentage}%"
                    ></div>
                </div>

                <span class="chart-percentage">
                    ${percentage}% (${count})
                </span>
            </div>
        `;
    }).join("");
}


if (!isArchiveMode) {
    loadResultsDistribution();
}

