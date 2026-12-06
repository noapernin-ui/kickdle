
(() => {
  "use strict";

  const $ = (selector) => document.querySelector(selector);

  const state = {
    lineup: [],
    season: null,
    language: "en",
    finished: false,
    lastGuessIncorrect: false,
    hintCompetition: null,
    solvedClub: null,
    hintShown: false,
    searchTimer: null,
    searchRequest: 0,
    selectedClub: null
  };

  const SLOT_ROWS = [
    [10, 9, 11], // Left winger, striker, right winger
    [6, 7, 8],   // Midfield
    [4, 2, 3, 5],// Fullbacks and centre backs
    [1]          // Goalkeeper
  ];

  const FLAG_CODES = {
    "France": "fr", "England": "gb-eng", "Scotland": "gb-sct", "Wales": "gb-wls",
    "Northern Ireland": "gb-nir", "Spain": "es", "Germany": "de", "Italy": "it",
    "Netherlands": "nl", "Pays-Bas": "nl", "Portugal": "pt", "Brazil": "br",
    "Argentina": "ar", "Belgium": "be", "Senegal": "sn", "Ivory Coast": "ci",
    "Côte d'Ivoire": "ci", "Morocco": "ma", "Cameroon": "cm", "Nigeria": "ng",
    "Uruguay": "uy", "Croatia": "hr", "Serbia": "rs", "Denmark": "dk",
    "Sweden": "se", "Norway": "no", "Switzerland": "ch", "Austria": "at",
    "Poland": "pl", "Ukraine": "ua", "Turkey": "tr", "Türkiye": "tr",
    "Ghana": "gh", "Japan": "jp", "South Korea": "kr", "Korea Republic": "kr",
    "United States": "us", "USA": "us", "Mexico": "mx", "Australia": "au",
    "Egypt": "eg", "Algeria": "dz", "Tunisia": "tn", "Mali": "ml",
    "Czech Republic": "cz", "Czechia": "cz", "Slovakia": "sk", "Romania": "ro",
    "Greece": "gr", "Ireland": "ie", "Republic of Ireland": "ie", "Finland": "fi",
    "Iceland": "is", "Russia": "ru", "Bosnia and Herzegovina": "ba",
    "Montenegro": "me", "Slovenia": "si", "Colombia": "co", "Chile": "cl",
    "Paraguay": "py", "Ecuador": "ec", "Peru": "pe", "Venezuela": "ve",
    "Canada": "ca", "New Zealand": "nz", "South Africa": "za", "DR Congo": "cd",
    "Democratic Republic of the Congo": "cd", "Angola": "ao", "Guinea": "gn",
    "Burkina Faso": "bf", "Cape Verde": "cv", "Cabo Verde": "cv","Benin": "bj",
"Botswana": "bw",
"Burundi": "bi",
"Central African Republic": "cf",
"Chad": "td",
"Comoros": "km",
"Republic of the Congo": "cg",
"Equatorial Guinea": "gq",
"Ethiopia": "et",
"Gabon": "ga",
"Gambia": "gm",
"Guinea-Bissau": "gw",
"Kenya": "ke",
"Liberia": "lr",
"Libya": "ly",
"Madagascar": "mg",
"Malawi": "mw",
"Mauritania": "mr",
"Mauritius": "mu",
"Mozambique": "mz",
"Namibia": "na",
"Niger": "ne",
"Rwanda": "rw",
"Sierra Leone": "sl",
"Tanzania": "tz",
"Togo": "tg",
"Uganda": "ug",
"Zambia": "zm",
"Zimbabwe": "zw",
"Eswatini": "sz",
"Lesotho": "ls",
"Seychelles": "sc",
"South Sudan": "ss","Albania": "al",
"Andorra": "ad",
"Armenia": "am",
"Azerbaijan": "az",
"Belarus": "by",
"Bulgaria": "bg",
"Cyprus": "cy",
"Estonia": "ee",
"Hungary": "hu",
"Kosovo": "xk",
"Latvia": "lv",
"Lithuania": "lt",
"Luxembourg": "lu",
"Moldova": "md",
"North Macedonia": "mk",
"Malta": "mt",
"Faroe Islands": "fo",
"Îles Féroé": "fo",
"Liechtenstein": "li",
"San Marino": "sm",
"Saint-Marin": "sm",
"Türkiye": "tr","Afghanistan": "af",
"Bahrain": "bh",
"Bangladesh": "bd",
"Bhutan": "bt",
"India": "in",
"Indonesia": "id",
"Iran": "ir",
"Iraq": "iq",
"Israel": "il",
"Jordan": "jo",
"Kazakhstan": "kz",
"Kuwait": "kw",
"Kyrgyzstan": "kg",
"Lebanon": "lb",
"Malaysia": "my",
"Maldives": "mv",
"Mongolia": "mn",
"Nepal": "np",
"Oman": "om",
"Pakistan": "pk",
"Palestine": "ps",
"Qatar": "qa",
"Saudi Arabia": "sa",
"Singapore": "sg",
"Syria": "sy",
"Tajikistan": "tj",
"Thailand": "th",
"Turkmenistan": "tm",
"United Arab Emirates": "ae",
"Uzbekistan": "uz",
"Vietnam": "vn",
"Yemen": "ye","Bolivia": "bo",
"Costa Rica": "cr",
"Cuba": "cu",
"Dominican Republic": "do",
"El Salvador": "sv",
"Guatemala": "gt",
"Haiti": "ht",
"Honduras": "hn",
"Jamaica": "jm",
"Nicaragua": "ni",
"Panama": "pa",
"Trinidad and Tobago": "tt",
"Barbados": "bb",
"Bermuda": "bm",
"Curacao": "cw",
"Curaçao": "cw",
"Guadeloupe": "gp",
"Martinique": "mq",
"Puerto Rico": "pr","Guyana": "gy",
"Suriname": "sr","Fiji": "fj",
"Papua New Guinea": "pg",
"Samoa": "ws",
"Solomon Islands": "sb",
"Tonga": "to",
"Vanuatu": "vu",
"New Caledonia": "nc",
  };

  function t(en, fr) {
    return state.language === "fr" ? fr : en;
  }
  // ==============================
  // SAUVEGARDE DE LA PARTIE
  // ==============================

  // Mode archive
const urlParams = new URLSearchParams(window.location.search);
const archiveDate = urlParams.get("date");
const isArchiveMode = /^\d{4}-\d{2}-\d{2}$/.test(archiveDate || "");
if (isArchiveMode) {
    const modeLabel = $("#game-mode-label");

    if (modeLabel) {
        modeLabel.dataset.en = "ARCHIVE";
        modeLabel.dataset.fr = "ARCHIVES";
    }
}
function getGameDate() {
    if (isArchiveMode) return archiveDate;

    return new Date().toISOString().slice(0, 10);
}

function getDailyStorageKey() {
    return `kickdle_missing_xi_${getGameDate()}`;
}

  function saveProgress() {
    const progress = {
      language: state.language,
      finished: state.finished,
      lastGuessIncorrect: state.lastGuessIncorrect,
      solvedClub: state.solvedClub,
      hintShown: state.hintShown,
      hintCompetition: state.hintCompetition
    };

    try {
      localStorage.setItem(
        getDailyStorageKey(),
        JSON.stringify(progress)
      );
    } catch (error) {
      console.error("Missing XI: unable to save progress", error);
    }
  }

  function restoreProgress() {
    try {
      const saved = localStorage.getItem(getDailyStorageKey());

      if (!saved) return;

      const progress = JSON.parse(saved);

      state.language = progress.language === "fr" ? "fr" : "en";
      state.finished = progress.finished === true;
      state.lastGuessIncorrect = progress.lastGuessIncorrect === true;
      state.solvedClub = progress.solvedClub || null;
      state.hintShown = progress.hintShown === true;
      state.hintCompetition = progress.hintCompetition || null;

      if (state.finished) {
        $("#club-search").disabled = true;
        $("#hint-button").disabled = true;
        $("#guess-button").disabled = true;
      }

      if (state.hintShown) {
        $("#hint-button").disabled = true;
      }

    } catch (error) {
      console.error("Missing XI: unable to restore progress", error);
    }
  }

    function applyLanguage() {
    document.documentElement.lang = state.language;

    document.querySelectorAll("[data-en][data-fr]").forEach((element) => {
      element.textContent = element.dataset[state.language];
    });

    const search = $("#club-search");

    if (search) {
      search.placeholder = search.dataset[`${state.language}Placeholder`] || "";
    }

    const switchButton = $("#language-switch");

    if (switchButton) {
      switchButton.textContent = state.language.toUpperCase();
    }

    // Message dynamique
    if (state.finished && state.solvedClub) {
      $("#game-message").className = "game-message success";
      $("#game-message").textContent = t(
        `Correct! The club was ${state.solvedClub}.`,
        `Bravo ! Le club était ${state.solvedClub}.`
      );

      $("#guess-button").textContent = t("Completed", "Terminé");

    } else if (state.lastGuessIncorrect) {
      $("#game-message").className = "game-message error";
      $("#game-message").textContent = t(
        "Not quite! Try another club.",
        "Ce n'est pas ça ! Essayez un autre club."
      );
    }

    // Indice dynamique
    if (state.hintCompetition) {
      const box = $("#hint-box");
      box.innerHTML = "";

      const label = document.createElement("strong");
      label.textContent = t("Competition: ", "Championnat : ");

      box.append(
        label,
        document.createTextNode(state.hintCompetition)
      );

      box.hidden = false;
    }

    if (state.hintShown && !state.finished) {
      $("#hint-button").textContent = t(
        "Hint revealed",
        "Indice révélé"
      );
    }

    saveProgress();
  }

  function getFlagUrl(country) {
    const code = FLAG_CODES[String(country || "").trim()];

    return code ? `https://flagcdn.com/w80/${code}.png` : "";
  }

  function normalizeLineup(raw) {
    const items = Array.isArray(raw) ? raw : [];

    return items
      .map((item) => ({
        slot_number: Number(item.slot_number),
        slot_name: item.slot_name || "",
        nationality: item.nationality || ""
      }))
      .filter((item) =>
        Number.isInteger(item.slot_number) &&
        item.slot_number >= 1 &&
        item.slot_number <= 11
      );
  }

  
function renderFormation() {
    const formation = $("#formation");

    formation.innerHTML = `
        <div class="pitch-markings" aria-hidden="true">
            <div class="pitch-center-circle"></div>
            <div class="pitch-center-spot"></div>
            <div class="pitch-penalty-area pitch-penalty-top"></div>
            <div class="pitch-penalty-area pitch-penalty-bottom"></div>
            <div class="pitch-goal-area pitch-goal-top"></div>
            <div class="pitch-goal-area pitch-goal-bottom"></div>
            <div class="pitch-penalty-spot pitch-spot-top"></div>
            <div class="pitch-penalty-spot pitch-spot-bottom"></div>
        </div>
    `;

    SLOT_ROWS.forEach((slotNumbers) => {
        const row = document.createElement("div");
        row.className = "formation-row";

        slotNumbers.forEach((slotNumber) => {
            const player = state.lineup.find(
                item => item.slot_number === slotNumber
            );

            const slot = document.createElement("div");
            slot.className = "player-slot";

            if (player) {
                const flagUrl = getFlagUrl(player.nationality);

                if (flagUrl) {
                    const flag = document.createElement("img");

                    flag.className = "slot-flag";
                    flag.src = flagUrl;
                    flag.alt = player.nationality;
                    flag.loading = "lazy";

                    flag.onerror = () => {
                        flag.remove();
                    };

                    slot.appendChild(flag);
                }
            }

            row.appendChild(slot);
        });

        formation.appendChild(row);
    });
}


  async function loadPuzzle() {
    const loading = $("#loading-message");

    try {
        let puzzle;

        if (isArchiveMode) {
            // Chargement d'une ancienne composition
            const { data, error } = await supabaseClient.rpc(
                "get_archived_club_lineup",
                { p_puzzle_date: archiveDate }
            );

            if (error) throw error;

            if (!data || !data.success) {
                throw new Error("Archive introuvable.");
            }

            puzzle = data;

        } else {
            // Chargement du puzzle quotidien
            const { data, error } = await supabaseClient.rpc(
                "get_daily_club_lineup"
            );

            if (error) throw error;

            puzzle = Array.isArray(data) ? data[0] : data;
        }

        if (!puzzle || !Array.isArray(puzzle.lineup)) {
            throw new Error("Composition invalide.");
        }

        state.lineup = normalizeLineup(puzzle.lineup);
        state.season = puzzle.season;

        $("#season-value").textContent = puzzle.season ?? "—";

        if (state.lineup.length !== 11) {
            throw new Error("La composition ne contient pas 11 joueurs.");
        }

        renderFormation();
        loading?.remove();

    } catch (error) {
        console.error("Erreur de chargement :", error);

        if (loading) {
            loading.textContent = "Impossible de charger cette composition.";
        }
    }
}

  function renderSuggestions(clubs) {
    const wrapper = $("#club-suggestions");

    wrapper.innerHTML = "";

    if (!clubs.length) {
      wrapper.hidden = true;

      $("#search-message").textContent = t(
        "No club found.",
        "Aucun club trouvé."
      );

      return;
    }

    clubs.forEach((club) => {
      const button = document.createElement("button");

      button.type = "button";
      button.className = "club-suggestion";
      button.setAttribute("role", "option");

      const logo = document.createElement("img");

      logo.src = `https://media.api-sports.io/football/teams/${club.team_id}.png`;
      logo.alt = "";
      logo.loading = "lazy";

      logo.onerror = () => {
        const fallback = document.createElement("span");

        fallback.className = "suggestion-fallback";
        fallback.textContent = String(club.team_name || "?")
          .trim()
          .charAt(0)
          .toUpperCase();

        logo.replaceWith(fallback);
      };

      const name = document.createElement("span");

      name.textContent = club.team_name;

      button.append(logo, name);

      button.addEventListener("click", () => {
        $("#club-search").value = club.team_name;
        state.selectedClub = club;

        wrapper.hidden = true;
        $("#search-message").textContent = "";

        submitGuess(club.team_name);
      });

      wrapper.append(button);
    });

    wrapper.hidden = false;

    $("#search-message").textContent = t(
      "Select a club or keep typing.",
      "Sélectionnez un club ou continuez à écrire."
    );
  }

  
async function searchClubs(query) {
    const cleanQuery = query.trim();
    const wrapper = $("#club-suggestions");
    const requestId = ++state.searchRequest;

    if (cleanQuery.length < 2) {
        wrapper.hidden = true;
        wrapper.innerHTML = "";

        $("#search-message").textContent = cleanQuery.length
            ? t(
                "Type at least two characters.",
                "Saisissez au moins deux caractères."
            )
            : "";

        return;
    }

    $("#search-message").textContent = t(
        "Searching clubs...",
        "Recherche des clubs..."
    );

    const { data, error } = await supabaseClient.rpc(
        "search_missing_xi_clubs",
        {
            p_search: cleanQuery
        }
    );

    if (requestId !== state.searchRequest) return;

    if (error) {
        console.error("Missing XI: club search failed", error);

        wrapper.hidden = true;

        $("#search-message").textContent = t(
            "Club search is temporarily unavailable.",
            "La recherche des clubs est momentanément indisponible."
        );

        return;
    }

    renderSuggestions(data || []);
}


  async function submitGuess(valueFromSuggestion) {
    if (state.finished) return;

    const answer = String(
      valueFromSuggestion ?? $("#club-search").value
    ).trim();

    if (!answer) {
      $("#search-message").textContent = t(
        "Enter a club name first.",
        "Saisissez d'abord le nom d'un club."
      );

      return;
    }

    const guessButton = $("#guess-button");

    guessButton.disabled = true;

    $("#club-suggestions").hidden = true;
    $("#game-message").className = "game-message";

    $("#game-message").textContent = t(
      "Checking your answer...",
      "Vérification de votre réponse..."
    );

    try {
      let data;
let error;

if (isArchiveMode) {
    ({ data, error } = await supabaseClient.rpc(
        "check_archived_club_lineup_answer",
        {
            p_answer: answer,
            p_puzzle_date: archiveDate
        }
    ));
} else {
    ({ data, error } = await supabaseClient.rpc(
        "check_daily_club_lineup_answer",
        { p_answer: answer }
    ));
}

      if (error) throw error;

      const result = Array.isArray(data) ? data[0] : data;

            if (result?.correct) {
        state.finished = true;
        state.lastGuessIncorrect = false;
        state.solvedClub = result.team_name;

        $("#game-message").className = "game-message success";

        $("#game-message").textContent = t(
          `Correct! The club was ${result.team_name}.`,
          `Bravo ! Le club était ${result.team_name}.`
        );

        $("#club-search").disabled = true;
        $("#hint-button").disabled = true;

        $("#guess-button").textContent = t(
          "Completed",
          "Terminé"
        );

        $("#guess-button").disabled = true;

        saveProgress();

            } else {
        state.lastGuessIncorrect = true;

        $("#game-message").className = "game-message error";

        $("#game-message").textContent = t(
          "Not quite! Try another club.",
          "Ce n'est pas ça ! Essayez un autre club."
        );

        $("#club-search").value = "";
        state.selectedClub = null;

        $("#search-message").textContent = "";
        $("#club-search").focus();

        saveProgress();
      }

    } catch (error) {
      console.error("Missing XI: answer check failed", error);

      $("#game-message").className = "game-message error";

      $("#game-message").textContent = t(
        "Unable to check your answer. Please try again.",
        "Impossible de vérifier votre réponse. Réessayez."
      );

    } finally {
      if (!state.finished) {
        guessButton.disabled = false;
      }
    }
  }

  async function showHint() {
    if (state.hintShown || state.finished) return;

    const button = $("#hint-button");

    button.disabled = true;

    try {
      let data;
let error;

if (isArchiveMode) {
    ({ data, error } = await supabaseClient.rpc(
        "get_archived_club_lineup_hint",
        { p_puzzle_date: archiveDate }
    ));
} else {
    ({ data, error } = await supabaseClient.rpc(
        "get_daily_club_lineup_hint"
    ));
}

      if (error) throw error;

      const hint = Array.isArray(data) ? data[0] : data;
      const competition = hint?.competition_name;
      state.hintCompetition = competition;

      if (!competition) {
        throw new Error("Competition hint is empty");
      }

      const box = $("#hint-box");

      box.innerHTML = "";

      const label = document.createElement("strong");

      label.textContent = t("Competition: ", "Championnat : ");

      box.append(
        label,
        document.createTextNode(competition)
      );

      box.hidden = false;

      state.hintShown = true;
saveProgress();
      button.textContent = t(
        "Hint revealed",
        "Indice révélé"
      );

    } catch (error) {
      console.error("Missing XI: hint failed", error);

      $("#game-message").className = "game-message error";

      $("#game-message").textContent = t(
        "Unable to load the hint. Please try again.",
        "Impossible de charger l'indice. Réessayez."
      );

      button.disabled = false;
    }
  }

    function init() {
    $("#year").textContent = new Date().getFullYear();

    restoreProgress();

        $("#language-switch")?.addEventListener("click", () => {
      state.language = state.language === "en" ? "fr" : "en";
      applyLanguage();
    });

    const input = $("#club-search");

    input.addEventListener("input", () => {
      state.selectedClub = null;

      clearTimeout(state.searchTimer);

      state.searchTimer = setTimeout(
        () => searchClubs(input.value),
        220
      );
    });

    input.addEventListener("keydown", (event) => {
      if (event.key === "Enter") {
        event.preventDefault();
        submitGuess();

      } else if (event.key === "Escape") {
        $("#club-suggestions").hidden = true;
      }
    });

    document.addEventListener("click", (event) => {
      if (!event.target.closest(".club-search-wrap")) {
        $("#club-suggestions").hidden = true;
      }
    });

    $("#guess-button").addEventListener("click", () => submitGuess());
    $("#hint-button").addEventListener("click", showHint);

    applyLanguage();
    loadPuzzle();
  }

  document.addEventListener("DOMContentLoaded", init);
})();
