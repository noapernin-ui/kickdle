
let currentLanguage = localStorage.getItem("kickdle-language") || "en";

const button = document.querySelector("#language-switch");
const container = document.querySelector("#archive-list");
const pagination = document.querySelector("#archive-pagination");

const daysPerPage = 10;
const firstArchiveDate = "2026-12-04";

let currentPage = 1;
let archiveDays = [];

const requiredGames = [
    "connections",
    "magic-square",
    "player-journey",
    "missing-xi"
];

const games = [
    {
        name: "Connections",
        image: "connections.png",
        url: "connections.html"
    },
    {
        name: "Magic Square",
        image: "Magic.png",
        url: "magic-square.html"
    },
    {
        name: "Player Journey",
        image: "Player.png",
        url: "player-journey.html"
    },
    {
        name: "Missing XI",
        image: "Missing.png",
        url: "missing-xi.html"
    }
];

// Récupération automatique des journées complètes
async function loadArchiveDays() {
    container.innerHTML = currentLanguage === "fr"
        ? "<p>Chargement des archives...</p>"
        : "<p>Loading archives...</p>";

    const rows = await getAllRows(
        "game_archive",
        "puzzle_date, game_slug"
    );

    if (!rows) {
        container.innerHTML = currentLanguage === "fr"
            ? "<p>Impossible de charger les archives.</p>"
            : "<p>Unable to load archives.</p>";
        return;
    }

    const gamesByDate = {};

    rows.forEach(row => {
        if (row.puzzle_date < firstArchiveDate) return;

        if (!gamesByDate[row.puzzle_date]) {
            gamesByDate[row.puzzle_date] = new Set();
        }

        gamesByDate[row.puzzle_date].add(row.game_slug);
    });

    archiveDays = Object.keys(gamesByDate)
        .filter(date =>
            requiredGames.every(game =>
                gamesByDate[date].has(game)
            )
        )
        .sort((a, b) => b.localeCompare(a));

    currentPage = 1;
    renderArchive();
}

function formatArchiveDate(dateString) {
    return new Intl.DateTimeFormat(
        currentLanguage === "fr" ? "fr-FR" : "en-GB",
        {
            weekday: "long",
            day: "numeric",
            month: "long",
            year: "numeric"
        }
    ).format(new Date(dateString + "T12:00:00"));
}

function renderArchive() {
    const totalPages = Math.ceil(archiveDays.length / daysPerPage);

    currentPage = Math.min(currentPage, Math.max(1, totalPages));

    if (archiveDays.length === 0) {
        container.innerHTML = currentLanguage === "fr"
            ? "<p>Aucune journée complète n'est disponible pour le moment.</p>"
            : "<p>No complete archive days are available yet.</p>";

        renderPagination(0);
        return;
    }

    const startIndex = (currentPage - 1) * daysPerPage;

    const visibleDays = archiveDays.slice(
        startIndex,
        startIndex + daysPerPage
    );

    container.innerHTML = visibleDays.map(date => `
        <article class="archive-day">
            <h2 class="archive-date">${formatArchiveDate(date)}</h2>

            <div class="archive-games">
                ${games.map(game => `
                    <a class="archive-game"
                       href="${game.url}?date=${date}">
                        <img src="./${game.image}" alt="${game.name}">
                        <span>${game.name}</span>
                    </a>
                `).join("")}
            </div>
        </article>
    `).join("");

    renderPagination(totalPages);
}

function renderPagination(totalPages) {
    if (!pagination) return;

    if (totalPages <= 1) {
        pagination.innerHTML = "";
        return;
    }

    pagination.innerHTML = `
        <button id="previous-page" ${currentPage === 1 ? "disabled" : ""}>
            ${currentLanguage === "fr" ? "Précédent" : "Previous"}
        </button>

        <span>${currentPage} / ${totalPages}</span>

        <button id="next-page" ${currentPage === totalPages ? "disabled" : ""}>
            ${currentLanguage === "fr" ? "Suivant" : "Next"}
        </button>
    `;

    document.querySelector("#previous-page").addEventListener("click", () => {
        if (currentPage > 1) {
            currentPage--;
            renderArchive();
            window.scrollTo({ top: 0, behavior: "smooth" });
        }
    });

    document.querySelector("#next-page").addEventListener("click", () => {
        if (currentPage < totalPages) {
            currentPage++;
            renderArchive();
            window.scrollTo({ top: 0, behavior: "smooth" });
        }
    });
}

function updateLanguage() {
    document.documentElement.lang = currentLanguage;

    document.querySelectorAll("[data-en]").forEach(el => {
        el.textContent = el.dataset[currentLanguage];
    });

    button.textContent = currentLanguage === "en" ? "EN" : "FR";

    renderArchive();
}

button.addEventListener("click", () => {
    currentLanguage = currentLanguage === "en" ? "fr" : "en";

    localStorage.setItem("kickdle-language", currentLanguage);

    updateLanguage();
});

document.querySelector("#year").textContent = new Date().getFullYear();

updateLanguage();
loadArchiveDays();
