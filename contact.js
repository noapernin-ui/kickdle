
const languageButton = document.getElementById("language-switch");
const yearElement = document.getElementById("year");

let currentLanguage = localStorage.getItem("kickdle-language") || "en";

function updateLanguage() {
    // Langue de la page
    document.documentElement.lang = currentLanguage;

    // Traduction des textes
    document.querySelectorAll("[data-en][data-fr]").forEach(element => {
        element.textContent = element.dataset[currentLanguage];
    });

    // Traduction des placeholders
    document.querySelectorAll("[data-en-placeholder][data-fr-placeholder]")
        .forEach(element => {
            element.placeholder =
                element.dataset[`${currentLanguage}Placeholder`];
        });

    // Le bouton affiche la langue actuellement utilisée
    languageButton.textContent = currentLanguage.toUpperCase();
}

// Changement de langue
languageButton.addEventListener("click", () => {
    currentLanguage = currentLanguage === "en" ? "fr" : "en";

    localStorage.setItem("kickdle-language", currentLanguage);

    updateLanguage();
});

// Année automatique
if (yearElement) {
    yearElement.textContent = new Date().getFullYear();
}

// Envoi du formulaire par e-mail
document.getElementById("contact-form").addEventListener("submit", event => {
    event.preventDefault();

    const name = document.getElementById("name").value;
    const email = document.getElementById("email").value;
    const subject = document.getElementById("subject").value;
    const message = document.getElementById("message").value;

    const body = `
Nom : ${name}
Email : ${email}

Message :
${message}
`;

    const mailto = `mailto:kickdle01@gmail.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

    window.location.href = mailto;
});

// Initialisation
updateLanguage();
