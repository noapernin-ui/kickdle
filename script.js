let currentLanguage = localStorage.getItem("kickdle-language") || "en";

const button = document.querySelector("#language-switch");

function updateLanguage() {
    document.documentElement.lang = currentLanguage;

    document.querySelectorAll("[data-en]").forEach(el => {
        el.textContent = el.dataset[currentLanguage];
    });

    button.textContent = currentLanguage === "en" ? "EN" : "FR";
}

// Appliquer la langue sauvegardée au chargement
updateLanguage();

// Changer de langue au clic
button.addEventListener("click", () => {
    currentLanguage = currentLanguage === "en" ? "fr" : "en";

    localStorage.setItem("kickdle-language", currentLanguage);

    updateLanguage();
});

document.querySelector("#today-date").textContent =
    new Intl.DateTimeFormat("en", {
        day: "numeric",
        month: "long",
        year: "numeric"
    }).format(new Date());

document.querySelector("#year").textContent = new Date().getFullYear();
console.log("getAllRows :", typeof getAllRows);
console.log("getTeams :", typeof getTeams);
console.log("getPlayerJourneys :", typeof getPlayerJourneys);
console.log("getPlayerStatistics :", typeof getPlayerStatistics);
console.log("getPlayerRelations :", typeof getPlayerRelations);

async function testData() {
    const tables = [
        ["teams", getTeams],
        ["player_journeys", getPlayerJourneys],
        ["player_statistics", getPlayerStatistics],
        ["player_relations", getPlayerRelations],
        ["teammate_groups", getTeammateGroups],
        ["selection_groups", getSelectionGroups]
    ];

    for (const [name, getData] of tables) {
        try {
            const data = await getData();
            console.log(name + " :", data.length, "lignes");
        } catch (error) {
            console.error(name, error);
        }
    }
}

testData();
