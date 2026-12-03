
(() => {
  "use strict";

  const $ = selector => document.querySelector(selector);

  const state = {
    language: localStorage.getItem("kickdle-language") || "en",
    puzzle: null,
    gameId: null,
    sessionId: null,
    selectedCell: null,
    foundCells: [],
    solutionCells: [],
    status: "playing",
    searchTimer: null
  };

  const text = (en, fr) => state.language === "fr" ? fr : en;

  const asObject = value =>
    Array.isArray(value) ? (value[0] || {}) : (value || {});

  // -------------------------
  // DATE ET SESSION
  // -------------------------

  function parisDate() {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: "Europe/Paris",
      year: "numeric",
      month: "2-digit",
      day: "2-digit"
    }).format(new Date());
  }

  function uuid() {
    if (crypto.randomUUID) return crypto.randomUUID();

    return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, c => {
      const r = Math.random() * 16 | 0;
      return (c === "x" ? r : (r & 3 | 8)).toString(16);
    });
  }

  function setStatus(message = "", kind = "") {
    const element = $("#ms-status");
    if (!element) return;

    element.textContent = message;
    element.className = "ms-status" + (kind ? " " + kind : "");
  }

  // -------------------------
  // LANGUE
  // -------------------------

  async function updateLanguage() {
    document.documentElement.lang = state.language;

    document.querySelectorAll("[data-en]").forEach(element => {
      const value = element.dataset[state.language];

      if (value !== undefined) {
        element.textContent = value;
      }
    });

    const languageButton = $("#language-switch");
    if (languageButton) {
      languageButton.textContent = state.language.toUpperCase();
    }

    const search = $("#ms-search");
    if (search) {
      search.placeholder = text(
        "Search a player...",
        "Rechercher un joueur..."
      );
    }

    renderBoard();

    await loadStats();

    if (state.status !== "playing" && state.gameId) {
      await showResult();
    }
  }

  // -------------------------
  // NORMALISATION
  // -------------------------

  function normalizePuzzle(raw) {
    const puzzle = asObject(raw);

    const clubs = puzzle.clubs || puzzle.teams || [];
    const nations = puzzle.nationalities || puzzle.nations || [];

    return {
      puzzle_id: puzzle.puzzle_id ?? puzzle.id,
      puzzle_date: puzzle.puzzle_date ?? puzzle.date,

      clubs: clubs.map((club, index) => ({
        ...club,
        row_index: Number(club.row_index ?? index + 1),
        team_name:
          club.team_name ??
          club.name ??
          club.club_name ??
          "Club"
      })),

      nationalities: nations.map((nation, index) => ({
        ...nation,
        col_index: Number(nation.col_index ?? index + 1),
        nationality:
          nation.nationality ??
          nation.name ??
          "Nationality",
        country_name:
          nation.country_name ??
          nation.label ??
          nation.nationality ??
          "Nationality"
      }))
    };
  }

  function normalizeFoundCells(raw) {
    if (Array.isArray(raw)) return raw;

    if (raw && typeof raw === "object") {
      return Object.entries(raw).map(([key, value]) => {
        const [row, col] = key.split(/[,_:]/).map(Number);

        return {
          row_index: row,
          col_index: col,
          ...(value || {})
        };
      });
    }

    return [];
  }

  function getCell(row, col) {
    return state.foundCells.find(cell =>
      Number(cell.row_index) === row &&
      Number(cell.col_index) === col
    );
  }

  // -------------------------
  // DRAPEAUX
  // -------------------------

  function getFlagUrl(country) {
    const codes = {
      "France": "fr",
      "England": "gb-eng",
      "Spain": "es",
      "Germany": "de",
      "Italy": "it",
      "Netherlands": "nl",
      "Pays-Bas": "nl",
      "Ghana": "gh",
      "Portugal": "pt",
      "Brazil": "br",
      "Argentina": "ar",
      "Belgium": "be",
      "Senegal": "sn",
      "Ivory Coast": "ci",
      "Côte d'Ivoire": "ci",
      "Morocco": "ma",
      "Cameroon": "cm",
      "Nigeria": "ng",
      "Uruguay": "uy",
      "Croatia": "hr"
    };

    const code = codes[country];

    return code
      ? `https://flagcdn.com/w160/${code}.png`
      : "";
  }

  // -------------------------
  // AFFICHAGE DE LA GRILLE
  // -------------------------

  function renderBoard() {
    const board = $("#ms-board");

    if (!board || !state.puzzle) return;

    board.innerHTML = "";

    const corner = document.createElement("div");
    corner.className = "ms-corner";
    board.append(corner);

    // Drapeaux en haut
    for (let col = 1; col <= 3; col++) {
      const nation = state.puzzle.nationalities.find(
        item => Number(item.col_index) === col
      ) || state.puzzle.nationalities[col - 1];

      const header = document.createElement("div");
      header.className = "ms-col-head";

      if (nation) {
        const flagUrl = getFlagUrl(
          nation.country_name || nation.nationality
        );

        if (flagUrl) {
          const flag = document.createElement("img");
          flag.className = "ms-country-flag";
          flag.src = flagUrl;
          flag.alt = nation.country_name || nation.nationality || "";
          flag.onerror = () => flag.remove();
          header.append(flag);
        }
      }

      board.append(header);
    }

    // Logos des clubs et cases
    for (let row = 1; row <= 3; row++) {
      const club = state.puzzle.clubs.find(
        item => Number(item.row_index) === row
      ) || state.puzzle.clubs[row - 1];

      const rowHeader = document.createElement("div");
      rowHeader.className = "ms-row-head";

      if (club) {
        const teamId = club.team_id || club.id;

        if (teamId) {
          const logo = document.createElement("img");
          logo.className = "ms-club-logo";
          logo.src = `https://media.api-sports.io/football/teams/${teamId}.png`;
          logo.alt = club.team_name || "";
          logo.onerror = () => logo.remove();
          rowHeader.append(logo);
        }
      }

      board.append(rowHeader);

      for (let col = 1; col <= 3; col++) {
        const found = getCell(row, col);

        const solution = !found
          ? state.solutionCells.find(cell =>
              Number(cell.row_index) === row &&
              Number(cell.col_index) === col
            )
          : null;

        const cell = document.createElement("button");
        cell.type = "button";
        cell.className = "ms-cell" + (found ? " found" : "");
        cell.disabled = !!found || !!solution || state.status !== "playing";

        if (found) {
          if (found.photo) {
            const image = document.createElement("img");
            image.className = "ms-player-photo";
            image.src = found.photo;
            image.alt = "";
            image.onerror = () => image.remove();
            cell.append(image);
          }

          const name = document.createElement("span");
          name.className = "ms-player-name";
          name.textContent = found.name || found.player_name || "Player";

          const points = document.createElement("span");
          points.className = "ms-player-points";
          points.textContent = `+${Number(found.points || 0)} pts`;

          cell.append(name, points);

        } else if (solution) {
          cell.classList.add("missed");

          if (solution.photo) {
            const image = document.createElement("img");
            image.className = "ms-player-photo";
            image.src = solution.photo;
            image.alt = "";
            image.onerror = () => image.remove();
            cell.append(image);
          }

          const name = document.createElement("span");
          name.className = "ms-player-name";
          name.textContent = solution.name || "Player";

          const points = document.createElement("span");
          points.className = "ms-player-points";
          points.textContent = `+${Number(solution.points)} pts`;

          cell.append(name, points);

        } else {
          const plus = document.createElement("span");
          plus.className = "ms-plus";
          plus.textContent = "+";

          const hint = document.createElement("span");
          hint.className = "ms-cell-hint";
          hint.textContent = text("Find a player", "Trouver un joueur");

          cell.append(plus, hint);

          cell.addEventListener("click", () => {
            openCell(row, col);
          });
        }

        board.append(cell);
      }
    }

    const count = state.foundCells.length;

    const score = state.foundCells.reduce(
      (sum, cell) => sum + Number(cell.points || 0),
      0
    );

    $("#ms-score").textContent = score;
    $("#ms-progress").textContent = `${count}/9`;
    $("#ms-abandon").disabled = state.status !== "playing";
  }

  // -------------------------
  // MODALE DE RECHERCHE
  // -------------------------

  function openCell(row, col) {
    if (state.status !== "playing" || getCell(row, col)) return;

    state.selectedCell = { row, col };

    const club = state.puzzle.clubs.find(
      item => Number(item.row_index) === row
    );

    const nation = state.puzzle.nationalities.find(
      item => Number(item.col_index) === col
    );

    $("#ms-cell-context").textContent =
      `${club?.team_name || ""} · ${nation?.country_name || nation?.nationality || ""}`;

    $("#ms-search").value = "";
    $("#ms-suggestions").innerHTML = "";

    const message = $("#ms-search-message");
    message.className = "ms-search-message";
    message.textContent = text(
      "Type at least two letters.",
      "Saisissez au moins deux lettres."
    );

    $("#ms-modal").hidden = false;

    setTimeout(() => $("#ms-search").focus(), 30);
  }

  function closeModal() {
    $("#ms-modal").hidden = true;
    state.selectedCell = null;
  }

  // -------------------------
  // RECHERCHE DE JOUEURS
  // -------------------------

  async function searchPlayers(query) {
    if (!state.selectedCell || query.trim().length < 2) {
      $("#ms-suggestions").innerHTML = "";

      $("#ms-search-message").textContent = text(
        "Type at least two letters.",
        "Saisissez au moins deux lettres."
      );

      return;
    }

    const message = $("#ms-search-message");
    message.className = "ms-search-message";
    message.textContent = text("Searching...", "Recherche...");

    const { row, col } = state.selectedCell;

    const { data, error } = await supabaseClient.rpc(
      "search_magic_square_players",
      {
        p_game_id: state.gameId,
        p_session_id: state.sessionId,
        p_row_index: row,
        p_col_index: col,
        p_search: query.trim()
      }
    );

    if (error) {
      console.error("Erreur recherche Magic Square :", error);

      message.className = "ms-search-message error";
      message.textContent = error.message || text(
        "Search error.",
        "Erreur de recherche."
      );

      return;
    }

    const players = Array.isArray(data)
      ? data
      : (data?.players || data?.results || []);

    renderSuggestions(players);
  }

  function renderSuggestions(players) {
    const wrap = $("#ms-suggestions");
    const message = $("#ms-search-message");

    wrap.innerHTML = "";

    if (!players.length) {
      message.className = "ms-search-message";
      message.textContent = text(
        "No player found.",
        "Aucun joueur trouvé."
      );
      return;
    }

    message.className = "ms-search-message";
    message.textContent = text(
      "Select a player.",
      "Sélectionnez un joueur."
    );

    players.forEach(player => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "ms-suggestion";

      if (player.photo) {
        const image = document.createElement("img");
        image.src = player.photo;
        image.alt = "";
        image.onerror = () => image.remove();
        button.append(image);
      }

      const info = document.createElement("span");

      const name = document.createElement("strong");
      name.textContent =
        player.name ||
        [player.firstname, player.lastname].filter(Boolean).join(" ");

      const subtitle = document.createElement("small");
      subtitle.textContent = text(
        "Choose this player",
        "Choisir ce joueur"
      );

      info.append(name, subtitle);
      button.append(info);

      button.addEventListener("click", () => {
        submitAnswer(player);
      });

      wrap.append(button);
    });
  }

  // -------------------------
  // VALIDATION D'UNE RÉPONSE
  // -------------------------

  async function submitAnswer(player) {
    if (!state.selectedCell) return;

    const { row, col } = state.selectedCell;
    const message = $("#ms-search-message");

    message.className = "ms-search-message";
    message.textContent = text("Checking...", "Vérification...");

    const { data, error } = await supabaseClient.rpc(
      "submit_magic_square_answer",
      {
        p_game_id: state.gameId,
        p_session_id: state.sessionId,
        p_row_index: row,
        p_col_index: col,
        p_player_id: player.player_id
      }
    );

    if (error) {
      console.error("Erreur validation :", error);

      message.className = "ms-search-message error";
      message.textContent = text(
        "Unable to submit this answer.",
        "Impossible de valider cette réponse."
      );

      return;
    }

    const result = asObject(data);

    const success =
      result.success ??
      result.correct ??
      result.valid ??
      false;

    if (!success) {
      message.className = "ms-search-message error";
      message.textContent = text(
        "✕ Wrong player! Try again.",
        "✕ Mauvais joueur ! Essaie encore."
      );
      return;
    }

    const returned = result.cell || result.answer || result;

    state.foundCells = normalizeFoundCells(
      result.found_cells ??
      result.game_state?.found_cells ??
      state.foundCells
    );

    if (!getCell(row, col)) {
      state.foundCells.push({
        row_index: row,
        col_index: col,
        player_id: player.player_id,
        name: returned.name || returned.player_name || player.name,
        photo: returned.photo || player.photo,
        points:
          returned.points ??
          result.points_awarded ??
          result.points ??
          0
      });
    }

    closeModal();
    renderBoard();

    setStatus(
      text("Correct answer!", "Bonne réponse !"),
      "success"
    );

    if (result.game_over || state.foundCells.length >= 9) {
      await finishGame(false);
    }
  }

  // -------------------------
  // RÉCUPÉRATION DE LA PARTIE
  // -------------------------

  async function loadState() {
    const { data, error } = await supabaseClient.rpc(
      "get_magic_square_state",
      {
        p_game_id: state.gameId,
        p_session_id: state.sessionId
      }
    );

    if (error) {
      console.error("Erreur get_magic_square_state :", error);
      throw error;
    }

    const result = asObject(data);

    state.foundCells = normalizeFoundCells(result.found_cells);
    state.status = result.status || "playing";

    renderBoard();

    if (state.status !== "playing") {
      await showResult();
    }
  }

  // -------------------------
  // STATISTIQUES
  // -------------------------

  
async function loadStats() {
    const statsContainer = $("#ms-stats");

    if (!state.puzzle?.puzzle_id) {
        console.warn("Puzzle ID introuvable pour les statistiques.");
        return;
    }

    try {
        const { data, error } = await supabaseClient.rpc(
            "get_magic_square_stats",
            {
                p_puzzle_id: state.puzzle.puzzle_id
            }
        );

        if (error) throw error;

        const stats = asObject(data);

        const average = stats.average_score;
        const best = stats.best_score;

        const played =
            Number(stats.games_finished ?? 0) +
            Number(stats.games_abandoned ?? 0);

        statsContainer.innerHTML = `
            <h2>${text("Today's results", "Résultats du jour")}</h2>

            <div class="ms-stats-grid">

                <div class="ms-stat-card">
                    <span>${text("Average score", "Score moyen")}</span>
                    <strong>${average != null ? Number(average).toFixed(1) : "—"}</strong>
                    <small>${text("points", "points")}</small>
                </div>

                <div class="ms-stat-card">
                    <span>${text("Best score", "Meilleur score")}</span>
                    <strong>${best != null ? best : "—"}</strong>
                    <small>${text("points", "points")}</small>
                </div>

            </div>

            <p class="ms-stats-completed">
                ${played} ${text(
                    "games played today",
                    "parties jouées aujourd'hui"
                )}
            </p>
        `;

    } catch (error) {
        console.error("Erreur chargement statistiques :", error);
        statsContainer.innerHTML = `
            <p>${text(
                "Unable to load today's results.",
                "Impossible de charger les résultats du jour."
            )}</p>
        `;
    }
}


  // -------------------------
  // FIN DE PARTIE
  // -------------------------

  async function finishGame(abandoned) {
    if (abandoned) {
      const { error } = await supabaseClient.rpc(
        "abandon_magic_square_game",
        {
          p_game_id: state.gameId,
          p_session_id: state.sessionId
        }
      );

      if (error) {
        console.error("Erreur abandon :", error);
        setStatus(
          text(
            "Unable to abandon the game.",
            "Impossible d'abandonner la partie."
          ),
          "error"
        );
        throw error;
      }

      state.status = "abandoned";
    } else {
      state.status = "finished";
    }

    await showResult();
    renderBoard();
    await loadStats();
  }

  async function showResult() {
    $("#ms-result").hidden = false;

    // Récupération des solutions des cases non trouvées
    state.solutionCells = [];

    try {
      const { data: solutionsData, error: solutionsError } =
        await supabaseClient.rpc(
          "get_magic_square_solutions",
          {
            p_game_id: state.gameId,
            p_session_id: state.sessionId
          }
        );

      if (solutionsError) {
        console.error(
          "Erreur récupération des solutions :",
          solutionsError
        );
      } else {
        const solutionsResult = asObject(solutionsData);

        if (solutionsResult.success) {
          state.solutionCells = solutionsResult.solutions || [];
        }
      }
    } catch (error) {
      console.error("Erreur récupération des solutions :", error);
    }

    const score = state.foundCells.reduce(
      (sum, cell) => sum + Number(cell.points || 0),
      0
    );

    let percentileHTML = "";

    try {
      const { data, error } = await supabaseClient.rpc(
        "get_magic_square_percentile",
        {
          p_game_id: state.gameId,
          p_session_id: state.sessionId
        }
      );

      if (!error) {
        const result = asObject(data);

        const percentile =
          result.top_percent ??
          result.percentile ??
          result.top_percentage;

        if (percentile != null) {
          const value = Number(percentile).toFixed(1);

          percentileHTML = `
            <div class="ms-percentile">
              <strong>${text("Top", "Top")} ${value}%</strong>
              <p>
                ${text(
                  "You performed better than most players!",
                  "Tu as fait mieux que la plupart des joueurs !"
                )}
              </p>
            </div>
          `;
        }
      }
    } catch (error) {
      console.warn("Percentile indisponible :", error);
    }

    $("#ms-result-text").innerHTML = `
      <div class="ms-final-score">
        <span>${text("Your score", "Votre score")}</span>
        <strong>${score} pts</strong>
      </div>

      ${percentileHTML}

      <p class="ms-result-message">
        ${state.status === "abandoned"
          ? text("You gave up.", "Tu as abandonné.")
          : text("Well played!", "Bien joué !")
        }
      </p>
    `;

    // Afficher les cases révélées
    renderBoard();
  }

  // -------------------------
  // MODALE D'ABANDON
  // -------------------------

  function openAbandonModal() {
    $("#ms-confirm-modal").hidden = false;
  }

  function closeAbandonModal() {
    $("#ms-confirm-modal").hidden = true;
  }

  // -------------------------
  // INITIALISATION
  // -------------------------

  async function startGame() {
    if (typeof supabaseClient === "undefined") {
      throw new Error("Supabase client not found. Check supabase.js.");
    }

    const date = parisDate();

    const { data: puzzleData, error: puzzleError } =
      await supabaseClient.rpc(
        "get_magic_square_daily_puzzle",
        {
          p_puzzle_date: date
        }
      );

    if (puzzleError) throw puzzleError;

    const rawPuzzle = asObject(puzzleData);

    if (!rawPuzzle || (!rawPuzzle.puzzle_id && !rawPuzzle.id)) {
      setStatus(
        text(
          "Today's puzzle is not available yet. Please come back later.",
          "La grille du jour n'est pas encore disponible. Revenez plus tard."
        ),
        "error"
      );
      return;
    }

    state.puzzle = normalizePuzzle(rawPuzzle);
    renderBoard();

    const sessionKey = `kickdle-magic-square-session-${date}`;

    state.sessionId = localStorage.getItem(sessionKey);

    if (!state.sessionId) {
      state.sessionId = uuid();
      localStorage.setItem(sessionKey, state.sessionId);
    }

    const { data: gameData, error: gameError } =
      await supabaseClient.rpc(
        "start_magic_square_game",
        {
          p_session_id: state.sessionId,
          p_puzzle_date: date
        }
      );

    if (gameError) throw gameError;

    state.gameId = Number(gameData);

    if (!Number.isInteger(state.gameId) || state.gameId <= 0) {
      throw new Error(
        `Invalid game ID returned: ${JSON.stringify(gameData)}`
      );
    }

    // Restaurer la partie sauvegardée
    await loadState();

    // Charger les statistiques
    await loadStats();
  }

  // -------------------------
  // ÉVÉNEMENTS
  // -------------------------

  function wireEvents() {
    $("#language-switch").addEventListener("click", async () => {
      state.language = state.language === "en" ? "fr" : "en";

      localStorage.setItem(
        "kickdle-language",
        state.language
      );

      await updateLanguage();
    });

    $("#ms-close").addEventListener("click", closeModal);

    $("#ms-modal").addEventListener("click", event => {
      if (event.target.dataset.close === "true") {
        closeModal();
      }
    });

    document.addEventListener("keydown", event => {
      if (event.key === "Escape") {
        closeModal();
        closeAbandonModal();
      }
    });

    $("#ms-search").addEventListener("input", event => {
      clearTimeout(state.searchTimer);

      const query = event.target.value;

      state.searchTimer = setTimeout(() => {
        searchPlayers(query);
      }, 250);
    });

    // Abandon
    $("#ms-abandon").addEventListener("click", () => {
      openAbandonModal();
    });

    $("#ms-confirm-continue").addEventListener("click", () => {
      closeAbandonModal();
    });

    $("#ms-confirm-giveup").addEventListener("click", async () => {
      const button = $("#ms-confirm-giveup");

      button.disabled = true;

      try {
        await finishGame(true);
        closeAbandonModal();
      } catch (error) {
        console.error(error);
      } finally {
        button.disabled = false;
      }
    });

    $(".ms-confirm-backdrop").addEventListener("click", () => {
      closeAbandonModal();
    });

    $("#ms-replay").addEventListener("click", () => {
      location.href = "index.html";
    });
  }

  // -------------------------
  // CHARGEMENT DE LA PAGE
  // -------------------------

  document.addEventListener("DOMContentLoaded", async () => {
    $("#year").textContent = new Date().getFullYear();

    wireEvents();

    try {
      await updateLanguage();
      await startGame();
    } catch (error) {
      console.error("Magic Square initialization error:", error);

      setStatus(
        text(
          "An error occurred while loading the game. Check the browser console and Supabase RPC responses.",
          "Une erreur est survenue au chargement. Vérifiez la console et les réponses RPC Supabase."
        ),
        "error"
      );
    }
  });

})();
