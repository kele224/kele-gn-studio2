document.getElementById("btn")?.addEventListener("click", () => {
  const msg = document.getElementById("msg");
  if (msg) msg.textContent = "Ça fonctionne ! " + new Date().toLocaleTimeString("fr-FR");
});