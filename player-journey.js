const giveUpModal = document.getElementById("give-up-modal");
const cancelGiveUpButton = document.getElementById("cancel-give-up");
const confirmGiveUpButton = document.getElementById("confirm-give-up");

let dailyStorageKey = null;

// Mode archive
const urlParams = new URLSearchParams(window.location.search);
const archiveDate = urlParams.get("date");
const isArchiveMode = /^\d{4}-\d{2}-\d{2}$/.test(archiveDate || "");
const returnButton = document.getElementById("return-button");

if (returnButton && isArchiveMode) {
    returnButton.onclick = () => {
        window.location.href = "archive.html";
    };
}
if (isArchiveMode) {
    document.getElementById("stats-section")?.style.setProperty("display", "none");
}
function getGameDate() {
    return isArchiveMode ? archiveDate : getParisDate();
}

const suggestionsList = document.getElementById("suggestions-list");

let selectedPlayer = null;
let searchTimeout = null;
let searchRequestId = 0;
const clubsList = document.getElementById("clubs-list");
const revealButton = document.getElementById("reveal-button");
const guessForm = document.getElementById("guess-form");
const guessInput = document.getElementById("guess-input");
const guessButton = document.getElementById("guess-button");
const giveUpButton = document.getElementById("give-up-button");
const gameMessage = document.getElementById("game-message");

const progressText = document.getElementById("progress-text");
const progressFill = document.getElementById("progress-fill");
const passagesCount = document.getElementById("passages-count");

const resultSection = document.getElementById("result-section");
const resultStatus = document.getElementById("result-status");
const resultPlayer = document.getElementById("result-player");

let totalPassages = 0;
let revealedCount = 0;
let gameFinished = false;
let isLoading = false;

let revealedClubs = [];


// ==========================================
// LANGUE FR / EN
// ==========================================

const translations = {
    fr: {
        dailyGame: "JEU QUOTIDIEN",
        description: "Retrouvez le joueur mystère à partir de son parcours en club. Moins vous révélez de clubs, meilleur est votre résultat !",
        progress: "Progression des indices",
        career: "Parcours du joueur",
        passage: "passage",
        passages: "passages",
        reveal: "Révéler le prochain club",
        allRevealed: "Tous les clubs sont révélés",
        loading: "Chargement...",
        guessTitle: "Qui est ce joueur ?",
        placeholder: "Rechercher un joueur...",
        validate: "Valider",
        giveUp: "Abandonner",
        statsTitle: "Statistiques du jour",
        playersFinished: "joueurs ont terminé le jeu",
        noStats: "Aucune partie terminée pour le moment.",
        statsError: "Impossible de charger les statistiques.",
        club: "club",
        clubs: "clubs",
        notFound: "Non trouvé",
        footer: "Un nouveau joueur mystère chaque jour.",
        victory: "Bravo ! Bonne réponse !",
        defeat: "Dommage, la réponse était :",
        selectPlayer: "Sélectionne un joueur dans la liste des suggestions.",
        checking: "Vérification...",
        wrongNext: "Mauvaise réponse ! Le club suivant est révélé.",
        wrongLast: "Mauvaise réponse ! Tous les clubs sont révélés.",
        verifyError: "Une erreur est survenue. Réessaie.",
        retrieving: "Récupération de la réponse...",
        answerUnavailable: "Réponse indisponible.",
        giveUpError: "Impossible de récupérer la réponse. Réessaie.",
        noSuggestions: "Aucun joueur trouvé",
        loadingPlayer: "Chargement du joueur mystère...",
        playerError: "Impossible de charger le joueur mystère. Réessaie plus tard.",
        clubError: "Impossible de révéler le club. Réessaie.",
        retry: "Réessayer",
        giveUpTitle: "Tu souhaites abandonner ?",
        giveUpDescription: "Tu es sûr de vouloir arrêter cette partie ? Le joueur mystère sera révélé et tu ne pourras plus rejouer aujourd'hui.",
        continue: "Continuer à jouer",
        confirmGiveUp: "Abandonner",
        home: "Retour à l'accueil"
    },

    en: {
        dailyGame: "DAILY GAME",
        description: "Find the mystery player from their club career. The fewer clubs you reveal, the better your result!",
        progress: "Clue progression",
        career: "Player career",
        passage: "appearance",
        passages: "appearances",
        reveal: "Reveal next club",
        allRevealed: "All clubs revealed",
        loading: "Loading...",
        guessTitle: "Who is this player?",
        placeholder: "Search for a player...",
        validate: "Submit",
        giveUp: "Give up",
        statsTitle: "Today's statistics",
        playersFinished: "players have completed the game",
        noStats: "No completed games yet.",
        statsError: "Unable to load statistics.",
        club: "club",
        clubs: "clubs",
        notFound: "Not found",
        footer: "A new mystery player every day.",
        victory: "Well done! Correct answer!",
        defeat: "Too bad, the answer was:",
        selectPlayer: "Select a player from the suggestions.",
        checking: "Checking...",
        wrongNext: "Wrong answer! The next club is revealed.",
        wrongLast: "Wrong answer! All clubs have been revealed.",
        verifyError: "Something went wrong. Please try again.",
        retrieving: "Retrieving the answer...",
        answerUnavailable: "Answer unavailable.",
        giveUpError: "Unable to retrieve the answer. Please try again.",
        noSuggestions: "No players found",
        loadingPlayer: "Loading mystery player...",
        playerError: "Unable to load the mystery player. Please try again later.",
        clubError: "Unable to reveal the club. Please try again.",
        retry: "Try again",
        giveUpTitle: "Do you want to give up?",
        giveUpDescription: "Are you sure you want to stop this game? The mystery player will be revealed and you won't be able to play again today.",
        continue: "Keep playing",
        confirmGiveUp: "Give up",
        home: "Back to home"
    }
};

let currentLanguage = localStorage.getItem("kickdle-language") || "fr";

if (!translations[currentLanguage]) {
    currentLanguage = "fr";
}

const t = key => translations[currentLanguage][key] || key;


function applyLanguage() {
    document.documentElement.lang = currentLanguage;

    const switchButton = document.getElementById("language-switch");

    if (switchButton) {
        switchButton.textContent = currentLanguage.toUpperCase();
    }

    const set = (selector, value) => {
        const element = document.querySelector(selector);
        if (element) element.textContent = value;
    };

    set(".pj-category", t("dailyGame"));
    set(".pj-description", t("description"));
    set(".pj-progress-label span", t("progress"));
    set(".pj-career-header h2", t("career"));
    set(".pj-guess-section h2", t("guessTitle"));
    set(".pj-stats-header h2", t("statsTitle"));
    const footerText = document.querySelector(".pj-footer span:last-child");

if (footerText) {
    footerText.textContent = currentLanguage === "en"
        ? "Play every day. No account needed."
        : "Jouez chaque jour. Aucun compte nécessaire.";
}

    guessInput.placeholder = t("placeholder");
    guessButton.textContent = t("validate");
    giveUpButton.textContent = t("giveUp");

    const homeButton = document.querySelector("#result-section button");

    if (homeButton) {
        homeButton.textContent = t("home");
    }

    set("#give-up-modal h2", t("giveUpTitle"));
    set("#give-up-modal p", t("giveUpDescription"));

    cancelGiveUpButton.textContent = t("continue");
    confirmGiveUpButton.textContent = t("confirmGiveUp");


    if (totalPassages > 0) {
        passagesCount.textContent =
            `${totalPassages} ${t(totalPassages === 1 ? "passage" : "passages")}`;
    }

    if (revealedCount > 0 && !gameFinished) {
        revealButton.textContent =
            revealedCount >= totalPassages
                ? t("allRevealed")
                : t("reveal");
    }

    if (gameFinished) {
        resultStatus.textContent = t(
            resultStatus.classList.contains("victory-banner")
                ? "victory"
                : "defeat"
        );
    }
}


// Bouton de changement de langue
const languageSwitch = document.getElementById("language-switch");

if (languageSwitch) {
    languageSwitch.addEventListener("click", () => {
        currentLanguage = currentLanguage === "fr" ? "en" : "fr";

        localStorage.setItem("kickdle-language", currentLanguage);

        applyLanguage();
        loadDailyStats();
    });
}


// ==========================================
// STATISTIQUES DU JOUR
// ==========================================

async function loadDailyStats() {
    if (isArchiveMode) return;

    // Le reste de ton code ne change pas
    const statsChart = document.getElementById("stats-chart");

    try {
        const { data, error } = await supabaseClient.rpc(
            "get_player_journey_stats"
        );

        if (error) throw error;

        const total = data.reduce(
            (sum, item) => sum + Number(item.attempts),
            0
        );

        
        statsChart.innerHTML = "";

        if (total === 0) {
            statsChart.innerHTML =
                `<p class="pj-loading">${t("noStats")}</p>`;
            return;
        }

        data.forEach(item => {
            const row = document.createElement("div");
            row.className = "pj-stat-row";

            const label = document.createElement("span");
            label.className = "pj-stat-label";

            if (item.category === "Non trouvé") {
    label.textContent = t("notFound");
} else {
    label.textContent =
        `${item.category} ${Number(item.category) === 1 ? t("club") : t("clubs")}`;
}

            const track = document.createElement("div");
            track.className = "pj-stat-track";

            const bar = document.createElement("div");
            bar.className = "pj-stat-bar";
            bar.style.width = `${Number(item.percentage)}%`;

            const value = document.createElement("span");
value.className = "pj-stat-value";
value.textContent =
    `${Number(item.percentage)}% (${item.attempts})`;

            track.appendChild(bar);
            row.append(label, track, value);
            statsChart.appendChild(row);
        });

    } catch (error) {
        console.error("Erreur lors du chargement des statistiques :", error);

        statsChart.innerHTML =
            `<p class="pj-loading">${t("statsError")}</p>`;
    }
}


// ==========================================
// CHARGER LE JOUEUR MYSTÈRE
// ==========================================


async function loadDailyPlayer() {
    try {
        let data = null;

        if (isArchiveMode) {
            const { data: archiveData, error } = await supabaseClient.rpc(
                "get_player_journey_archived_puzzle",
                { p_puzzle_date: archiveDate }
            );

            if (error) throw error;

            if (!archiveData || !archiveData.success) {
                throw new Error("Archive introuvable.");
            }

            data = archiveData;
        } else {
            const { data: dailyData, error } = await supabaseClient.rpc(
                "get_player_journey_daily_puzzle"
            );

            if (error) throw error;

            data = dailyData;
        }

        if (!data || !data.first_club) {
            throw new Error("Aucun joueur disponible.");
        }

        totalPassages = Number(data.total_passages);

        dailyStorageKey = `kickdle_player_journey_${getGameDate()}`;

        if (restoreGame()) {
            return;
        }

        revealedClubs = [data.first_club];
        revealedCount = 1;

        renderClubs();
        updateProgress();

        saveGame();

        revealButton.disabled = totalPassages <= 1;

        if (totalPassages <= 1) {
            revealButton.textContent = t("allRevealed");
        }

    } catch (error) {
        console.error("Erreur de chargement :", error);

        clubsList.innerHTML =
            `<p class="pj-loading">${t("playerError")}</p>`;

        revealButton.disabled = true;
        guessButton.disabled = true;
        giveUpButton.disabled = true;
    }
}



// ==========================================
// AFFICHER LES CLUBS RÉVÉLÉS
// ==========================================

function renderClubs() {
    clubsList.innerHTML = "";
    clubsList.classList.add("pj-timeline");

    revealedClubs.forEach((club, index) => {

        const clubElement = document.createElement("div");
        clubElement.className = "pj-timeline-item";

        // Logo
        const logoContainer = document.createElement("div");
        logoContainer.className = "pj-logo-container";

        const logo = document.createElement("img");
        logo.className = "pj-club-logo";
        logo.src = `https://media.api-sports.io/football/teams/${club.TeamId}.png`;
        logo.alt = club.TeamName;

        logo.onerror = () => {
            logo.style.display = "none";
            logoContainer.textContent =
                club.TeamName.substring(0, 3).toUpperCase();
        };

        logoContainer.appendChild(logo);

        // Nom du club
        const name = document.createElement("div");
        name.className = "pj-club-name";
        name.textContent = club.TeamName;

        // Année d'arrivée
        const year = document.createElement("div");
        year.className = "pj-club-year";
        year.textContent = club.ArrivalYear;

        clubElement.appendChild(logoContainer);
        clubElement.appendChild(name);
        clubElement.appendChild(year);

        clubsList.appendChild(clubElement);

        // Flèche entre les clubs
        if (index < revealedClubs.length - 1) {
            const arrow = document.createElement("div");
            arrow.className = "pj-timeline-arrow";
            arrow.textContent = "→";

            clubsList.appendChild(arrow);
        }
    });
}


// ==========================================
// METTRE À JOUR LA PROGRESSION
// ==========================================

function updateProgress() {
    progressText.textContent = `${revealedCount} / ${totalPassages}`;

    const percentage = totalPassages > 0
        ? (revealedCount / totalPassages) * 100
        : 0;

    progressFill.style.width = `${percentage}%`;
}


// ==========================================
// RÉVÉLER LE PROCHAIN CLUB
// ==========================================


async function revealNextClub() {
    if (gameFinished || isLoading || revealedCount >= totalPassages) {
        return;
    }

    isLoading = true;
    revealButton.disabled = true;
    revealButton.textContent = t("loading");

    try {
        const nextIndex = revealedCount + 1;

        let result;

        if (isArchiveMode) {
            result = await supabaseClient.rpc(
                "reveal_player_journey_archived_club",
                {
                    p_reveal_index: nextIndex,
                    p_puzzle_date: archiveDate
                }
            );
        } else {
            result = await supabaseClient.rpc(
                "reveal_player_journey_club",
                {
                    p_reveal_index: nextIndex
                }
            );
        }

        const { data, error } = result;

        if (error) throw error;

        if (!data || data.success === false || !data.TeamName) {
            throw new Error("Impossible de récupérer ce club.");
        }

        revealedClubs.push(data);
        revealedCount++;

        renderClubs();
        updateProgress();
        saveGame();

        if (revealedCount >= totalPassages) {
            revealButton.textContent = t("allRevealed");
            revealButton.disabled = true;
        } else {
            revealButton.textContent = t("reveal");
            revealButton.disabled = false;
        }

    } catch (error) {
        console.error("Erreur de révélation :", error);

        gameMessage.textContent = t("clubError");

        revealButton.textContent = t("retry");
        revealButton.disabled = false;

    } finally {
        isLoading = false;
    }
}



// ==========================================
// VÉRIFIER LA RÉPONSE
// ==========================================


async function checkGuess(event) {
    event.preventDefault();

    if (gameFinished || isLoading) return;

    const guess = guessInput.value.trim();

    if (!selectedPlayer || guess !== selectedPlayer) {
        gameMessage.textContent = t("selectPlayer");
        return;
    }

    if (!guess) return;

    isLoading = true;
    guessButton.disabled = true;
    gameMessage.textContent = t("checking");

    try {
        let result;

        if (isArchiveMode) {
            result = await supabaseClient.rpc(
                "check_player_journey_archived_guess",
                {
                    p_guess: guess,
                    p_puzzle_date: archiveDate
                }
            );
        } else {
            result = await supabaseClient.rpc(
                "check_player_journey_guess",
                {
                    p_guess: guess
                }
            );
        }

        const { data, error } = result;

        if (error) throw error;

        if (!data || data.success === false) {
            throw new Error("Impossible de vérifier la réponse.");
        }

        if (data.correct) {
            finishGame(true, data.player_name);

        } else {
            guessInput.value = "";
            selectedPlayer = null;

            if (revealedCount < totalPassages) {
                gameMessage.textContent = t("wrongNext");

                isLoading = false;

                await revealNextClub();

            } else {
                gameMessage.textContent = t("wrongLast");
            }

            guessInput.focus();
        }

    } catch (error) {
        console.error("Erreur de vérification :", error);

        gameMessage.textContent = t("verifyError");

    } finally {
        isLoading = false;

        if (!gameFinished) {
            guessButton.disabled = false;
        }
    }
}



// ==========================================
// ABANDONNER
// ==========================================

function giveUp() {
    if (gameFinished || isLoading) return;

    giveUpModal.classList.remove("hidden");
}



async function confirmGiveUp() {
    if (gameFinished || isLoading) return;

    giveUpModal.classList.add("hidden");

    isLoading = true;
    giveUpButton.disabled = true;
    gameMessage.textContent = t("retrieving");

    try {
        let result;

        if (isArchiveMode) {
            result = await supabaseClient.rpc(
                "reveal_player_journey_archived_answer",
                {
                    p_puzzle_date: archiveDate
                }
            );
        } else {
            result = await supabaseClient.rpc(
                "reveal_player_journey_answer"
            );
        }

        const { data, error } = result;

        if (error) throw error;

        if (!data || data.success === false || !data.player_name) {
            throw new Error(t("answerUnavailable"));
        }

        finishGame(false, data.player_name);

    } catch (error) {
        console.error("Erreur d'abandon :", error);

        gameMessage.textContent = t("giveUpError");
        giveUpButton.disabled = false;

    } finally {
        isLoading = false;
    }
}



// ==========================================
// ENREGISTRER LE RÉSULTAT
// ==========================================

async function recordAttempt(won) {
    if (isArchiveMode) return;

    try {
        const { data, error } = await supabaseClient.rpc(
            "record_player_journey_attempt",
            {
                p_anonymous_id: getAnonymousId(),
                p_won: won,
                p_revealed_count: revealedCount,
                p_total_passages: totalPassages
            }
        );

        if (error) throw error;

        console.log("Résultat enregistré :", data);

        await loadDailyStats();

    } catch (error) {
        console.error(
            "Erreur d'enregistrement des statistiques :",
            error
        );
    }
}


// ==========================================
// TERMINER LA PARTIE
// ==========================================

function finishGame(won, playerName, shouldRecord = true) {
    if (gameFinished) return;

    gameFinished = true;

    guessButton.disabled = true;
    guessInput.disabled = true;
    revealButton.disabled = true;
    giveUpButton.disabled = true;

    guessForm.classList.add("hidden");
    revealButton.classList.add("hidden");
    giveUpButton.classList.add("hidden");
    gameMessage.classList.add("hidden");

    resultSection.classList.remove("hidden");

    if (won) {
        resultStatus.textContent = t("victory");
    } else {
        resultStatus.textContent = t("defeat");
    }

    resultStatus.className = won
        ? "pj-result-banner victory-banner"
        : "pj-result-banner defeat-banner";

    resultPlayer.textContent = playerName;

    saveGame();

    // Enregistrer le résultat uniquement lors de la fin réelle de la partie
    if (shouldRecord) {
        recordAttempt(won);
    }
}


// ==========================================
// ÉVÉNEMENTS
// ==========================================

revealButton.addEventListener("click", revealNextClub);
guessForm.addEventListener("submit", checkGuess);
giveUpButton.addEventListener("click", giveUp);


// ==========================================
// DÉMARRAGE DU JEU
// ==========================================

applyLanguage();
loadDailyPlayer();
loadDailyStats();


// ==========================================
// RECHERCHER LES JOUEURS
// ==========================================

async function searchPlayerSuggestions() {
    const query = guessInput.value.trim();

    selectedPlayer = null;
    suggestionsList.innerHTML = "";
    suggestionsList.classList.remove("active");

    clearTimeout(searchTimeout);

    if (query.length < 2) return;

    searchTimeout = setTimeout(async () => {
        const requestId = ++searchRequestId;

        try {
            const { data, error } = await supabaseClient.rpc(
                "search_player_journey_suggestions",
                { p_query: query }
            );

            if (error) throw error;

            // Ignorer les anciennes recherches
            if (
                requestId !== searchRequestId ||
                guessInput.value.trim() !== query
            ) {
                return;
            }

            suggestionsList.innerHTML = "";

            if (!data || data.length === 0) {
                suggestionsList.innerHTML =
                    `<div class="pj-no-suggestions">${t("noSuggestions")}</div>`;

            } else {
                data.forEach(player => {
                    const option = document.createElement("div");

                    option.className = "pj-suggestion";
                    option.textContent = player.player_name;

                    option.addEventListener("mousedown", event => {
                        event.preventDefault();

                        guessInput.value = player.player_name;
                        selectedPlayer = player.player_name;

                        suggestionsList.innerHTML = "";
                        suggestionsList.classList.remove("active");
                    });

                    suggestionsList.appendChild(option);
                });
            }

            suggestionsList.classList.add("active");

        } catch (error) {
            console.error("Erreur de recherche :", error);
        }

    }, 250);
}


guessInput.addEventListener("input", searchPlayerSuggestions);


// ==========================================
// DATE DU JOUR À PARIS
// ==========================================

function getParisDate() {
    return new Intl.DateTimeFormat("en-CA", {
        timeZone: "Europe/Paris",
        year: "numeric",
        month: "2-digit",
        day: "2-digit"
    }).format(new Date());
}


// ==========================================
// SAUVEGARDER LA PARTIE
// ==========================================

function saveGame() {
    if (!dailyStorageKey || totalPassages === 0) return;

    const gameState = {
        revealedClubs,
        revealedCount,
        gameFinished,

        finishedPlayer: gameFinished
            ? resultPlayer.textContent
            : null,

        won: gameFinished &&
            resultStatus.classList.contains("victory-banner")
    };

    localStorage.setItem(
        dailyStorageKey,
        JSON.stringify(gameState)
    );
}


// ==========================================
// RESTAURER LA PARTIE
// ==========================================

function restoreGame() {
    const saved = localStorage.getItem(dailyStorageKey);

    if (!saved) return false;

    try {
        const state = JSON.parse(saved);

        if (
            !Array.isArray(state.revealedClubs) ||
            state.revealedClubs.length === 0 ||
            !state.revealedClubs[0].TeamName ||
            Number(state.revealedCount) !== state.revealedClubs.length ||
            Number(state.revealedCount) > totalPassages ||
            !state.revealedClubs.every(club =>
                club && club.TeamName && club.ArrivalYear != null
            )
        ) {
            throw new Error("Sauvegarde invalide");
        }

        revealedClubs = state.revealedClubs;
        revealedCount = state.revealedCount;

        renderClubs();
        updateProgress();

        // Restaurer une partie déjà terminée sans l'enregistrer à nouveau
        if (state.gameFinished === true) {
            gameFinished = false;

            finishGame(
                state.won === true,
                state.finishedPlayer || "Joueur mystère",
                false
            );

            return true;
        }

        if (revealedCount >= totalPassages) {
            revealButton.textContent = t("allRevealed");
            revealButton.disabled = true;

        } else {
            revealButton.textContent = t("reveal");
            revealButton.disabled = false;
        }

        return true;

    } catch (error) {
        console.error("Erreur de restauration :", error);

        localStorage.removeItem(dailyStorageKey);

        return false;
    }
}


// ==========================================
// FERMER LA FENÊTRE D'ABANDON
// ==========================================

cancelGiveUpButton.addEventListener("click", () => {
    giveUpModal.classList.add("hidden");
});

confirmGiveUpButton.addEventListener("click", confirmGiveUp);

giveUpModal.querySelector(".pj-modal-overlay")
    .addEventListener("click", () => {
        giveUpModal.classList.add("hidden");
    });