let lang="en";const button=document.querySelector("#language-switch");
button.addEventListener("click",()=>{lang=lang==="en"?"fr":"en";document.documentElement.lang=lang;document.querySelectorAll("[data-en]").forEach(el=>el.textContent=el.dataset[lang]);button.textContent=lang==="en"?"EN":"FR";});
document.querySelector("#today-date").textContent=new Intl.DateTimeFormat("en",{day:"numeric",month:"long",year:"numeric"}).format(new Date());
document.querySelector("#year").textContent=new Date().getFullYear();
