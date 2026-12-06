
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
    searchTimer: null,
    searchRequest: 0
  };

  const text = (en, fr) => state.language === "fr" ? fr : en;

  const asObject = value =>
    Array.isArray(value) ? (value[0] || {}) : (value || {});

  // =====================================================
  // NATIONALITÉS ET DRAPEAUX
  // =====================================================

  const COUNTRY_CODES = {
    "france": "fr",
  "français": "fr",
  "française": "fr",
  "england": "gb-eng",
  "angleterre": "gb-eng",
  "scotland": "gb-sct",
  "écosse": "gb-sct",
  "wales": "gb-wls",
  "pays de galles": "gb-wls",
  "spain": "es",
  "espagne": "es",
  "germany": "de",
  "allemagne": "de",
  "italy": "it",
  "italie": "it",
  "netherlands": "nl",
  "pays-bas": "nl",
  "portugal": "pt",
  "brazil": "br",
  "brésil": "br",
  "argentina": "ar",
  "argentine": "ar",
  "belgium": "be",
  "belgique": "be",
  "senegal": "sn",
  "sénégal": "sn",
  "ivory coast": "ci",
  "côte d'ivoire": "ci",
  "morocco": "ma",
  "maroc": "ma",
  "cameroon": "cm",
  "cameroun": "cm",
  "nigeria": "ng",
  "nigéria": "ng",
  "uruguay": "uy",
  "croatia": "hr",
  "croatie": "hr",
  "serbia": "rs",
  "serbie": "rs",
  "denmark": "dk",
  "danemark": "dk",
  "sweden": "se",
  "suède": "se",
  "norway": "no",
  "norvège": "no",
  "switzerland": "ch",
  "suisse": "ch",
  "austria": "at",
  "autriche": "at",
  "poland": "pl",
  "pologne": "pl",
  "ukraine": "ua",
  "turkey": "tr",
  "turquie": "tr",
  "ghana": "gh",
  "japan": "jp",
  "japon": "jp",
  "south korea": "kr",
  "corée du sud": "kr",
  "united states": "us",
  "états-unis": "us",
  "usa": "us",
  "mexico": "mx",
  "mexique": "mx",
  "australia": "au",
  "australie": "au",
  "egypt": "eg",
  "égypte": "eg",
  "algeria": "dz",
  "algérie": "dz",
  "tunisia": "tn",
  "tunisie": "tn",
  "mali": "ml",
  "czech republic": "cz",
  "république tchèque": "cz",
  "slovakia": "sk",
  "slovaquie": "sk",
  "romania": "ro",
  "roumanie": "ro",
  "greece": "gr",
  "grèce": "gr",
  "ireland": "ie",
  "irlande": "ie",
  "finland": "fi",
  "finlande": "fi",
  "iceland": "is",
  "islande": "is",
  "russia": "ru",
  "russie": "ru",
  "bosnia and herzegovina": "ba",
  "bosnie-herzégovine": "ba",
  "montenegro": "me",
  "monténégro": "me",
  "slovenia": "si",
  "slovénie": "si",
  "colombia": "co",
  "colombie": "co",
  "chile": "cl",
  "chili": "cl",
  "paraguay": "py",
  "ecuador": "ec",
  "équateur": "ec",
  "peru": "pe",
  "pérou": "pe",
  "venezuela": "ve",
  "canada": "ca",
  "new zealand": "nz",
  "nouvelle-zélande": "nz",
  "south africa": "za",
  "afrique du sud": "za",
  "dr congo": "cd",
  "rd congo": "cd",
  "angola": "ao",
  "guinea": "gn",
  "guinée": "gn",
  "burkina faso": "bf",
  "cape verde": "cv",
  "cap-vert": "cv",
  "swedish": "se",
"suédois": "se",
"suédoise": "se",
"swe": "se",
  };

  function normalizeCountry(country) {
    return String(country || "")
      .trim()
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/\s+/g, " ");
  }
const NORMALIZED_COUNTRY_CODES = Object.fromEntries(
  Object.entries(COUNTRY_CODES).map(([country, code]) => [
    normalizeCountry(country),
    code
  ])
);
  function getFlagUrl(country) {
    const normalized = normalizeCountry(country);
    const code = NORMALIZED_COUNTRY_CODES[normalized];

    if (!code) {
      console.warn("Magic Square - pays non reconnu :", country);
      return "";
    }

    return `https://flagcdn.com/w80/${code}.png`;
  }

  // =====================================================
  // DATE ET SESSION
  // =====================================================

  function parisDate() {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: "Europe/Paris",
      year: "numeric",
      month: "2-digit",
      day: "2-digit"
    }).format(new Date());
  }
function getGameDate() {
  const params = new URLSearchParams(window.location.search);
  const requestedDate = params.get("date");

  if (!requestedDate) {
    return parisDate();
  }

  // Vérification stricte du format YYYY-MM-DD
  if (!/^\d{4}-\d{2}-\d{2}$/.test(requestedDate)) {
    throw new Error("Date d'archive invalide.");
  }

  const parsed = new Date(`${requestedDate}T12:00:00`);

  if (
    Number.isNaN(parsed.getTime()) ||
    parsed.toISOString().slice(0, 10) !== requestedDate
  ) {
    throw new Error("Date d'archive invalide.");
  }

  return requestedDate;
}

const isArchiveMode = new URLSearchParams(window.location.search).has("date");
  function uuid() {
    if (crypto.randomUUID) {
      return crypto.randomUUID();
    }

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

  // =====================================================
  // LANGUE
  // =====================================================

  async function updateLanguage() {
    document.documentElement.lang = state.language;

    document.querySelectorAll("[data-en][data-fr]").forEach(element => {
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

    // On ne charge les statistiques que si le puzzle existe.
    if (state.puzzle?.puzzle_id) {
      await loadStats();
    }

    if (state.status !== "playing" && state.gameId) {
      await showResult();
    }
  }

  // =====================================================
  // NORMALISATION DES DONNÉES
  // =====================================================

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
          nation.name ??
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

  // =====================================================
  // AFFICHAGE DE LA GRILLE
  // =====================================================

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
        const country = nation.country_name || nation.nationality;
        const flagUrl = getFlagUrl(country);

        if (flagUrl) {
          const flag = document.createElement("img");

          flag.className = "ms-country-flag";
          flag.src = flagUrl;
          flag.alt = country || "";
          flag.loading = "lazy";

          flag.onerror = () => {
            flag.remove();
          };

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
          logo.loading = "lazy";

          logo.onerror = () => {
            logo.remove();
          };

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
          name.textContent = solution.name || solution.player_name || "Player";

          const points = document.createElement("span");
          points.className = "ms-player-points";
          points.textContent = `+${Number(solution.points || 0)} pts`;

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

  // =====================================================
  // MODALE DE RECHERCHE
  // =====================================================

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
    state.searchRequest++;
  }

  // =====================================================
  // RECHERCHE DE JOUEURS
  // =====================================================

  async function searchPlayers(query) {
    const cleanQuery = query.trim();

    if (!state.selectedCell || cleanQuery.length < 2) {
      $("#ms-suggestions").innerHTML = "";

      $("#ms-search-message").textContent = text(
        "Type at least two letters.",
        "Saisissez au moins deux lettres."
      );

      return;
    }

    const requestId = ++state.searchRequest;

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
        p_search: cleanQuery
      }
    );

    if (requestId !== state.searchRequest) return;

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

  // =====================================================
  // VALIDATION D'UNE RÉPONSE
  // =====================================================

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

  // =====================================================
  // RÉCUPÉRATION DE LA PARTIE
  // =====================================================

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

  // =====================================================
  // STATISTIQUES
  // =====================================================

  async function loadStats() {
    const statsContainer = $("#ms-stats");
if (isArchiveMode) {
    statsContainer.innerHTML = "";
    statsContainer.hidden = true;
    return;
}

statsContainer.hidden = false;
    // Évite de demander les statistiques avant le chargement du puzzle.
    if (!state.puzzle?.puzzle_id) return;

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

  // =====================================================
  // FIN DE PARTIE
  // =====================================================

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

if (!isArchiveMode) {
    await loadStats();
}
  }

  async function showResult() {
    $("#ms-result").hidden = false;

    state.solutionCells = [];

    // Récupération des solutions des cases non trouvées.
    try {
      const { data, error } = await supabaseClient.rpc(
        "get_magic_square_solutions",
        {
          p_game_id: state.gameId,
          p_session_id: state.sessionId
        }
      );

      if (error) {
        console.error("Erreur récupération des solutions :", error);

      } else {
        const result = asObject(data);

        if (result.success) {
          state.solutionCells = result.solutions || [];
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

if (!isArchiveMode) {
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

    renderBoard();
  }

  // =====================================================
  // MODALE D'ABANDON
  // =====================================================

  function openAbandonModal() {
    $("#ms-confirm-modal").hidden = false;
  }

  function closeAbandonModal() {
    $("#ms-confirm-modal").hidden = true;
  }

  // =====================================================
  // INITIALISATION DE LA PARTIE
  // =====================================================

  async function startGame() {
    if (typeof supabaseClient === "undefined") {
      throw new Error("Supabase client not found. Check supabase.js.");
    }

    const date = getGameDate();

let rawPuzzle;

if (isArchiveMode) {
  // Récupération du snapshot historique.
  const { data, error } = await supabaseClient
    .from("game_archive")
    .select("puzzle_data")
    .eq("game_slug", "magic-square")
    .eq("puzzle_date", date)
    .single();

  if (error) throw error;

  rawPuzzle = asObject(data.puzzle_data);

  // Le puzzle_id est stocké dans l'objet "puzzle" du snapshot.
  rawPuzzle.puzzle_id = rawPuzzle.puzzle?.puzzle_id;

} else {
  // Chargement habituel du puzzle quotidien.
  const { data, error } = await supabaseClient.rpc(
    "get_magic_square_daily_puzzle",
    {
      p_puzzle_date: date
    }
  );

  if (error) throw error;

  rawPuzzle = asObject(data);
}

if (!rawPuzzle.puzzle_id && !rawPuzzle.id) {
  throw new Error("Puzzle introuvable pour la date " + date);
}

state.puzzle = normalizePuzzle(rawPuzzle);

    if (
      state.puzzle.clubs.length !== 3 ||
      state.puzzle.nationalities.length !== 3
    ) {
      throw new Error(
        "The puzzle must contain exactly 3 clubs and 3 nationalities."
      );
    }

    renderBoard();

    // Une session par joueur et par journée.
    // Elle permet de retrouver la partie après actualisation.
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

    // Restaurer la partie existante depuis Supabase.
    await loadState();

    // Les statistiques sont chargées après la récupération du puzzle.
    if (!isArchiveMode) {
  await loadStats();
}
  }

  // =====================================================
  // ÉVÉNEMENTS
  // =====================================================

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
    location.href = isArchiveMode
        ? "archive.html"
        : "index.html";
});
  }

  // =====================================================
  // CHARGEMENT DE LA PAGE
  // =====================================================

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
