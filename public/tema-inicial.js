// Tema antes del primer pintado: sin parpadeo claro/oscuro.
// Misma lógica que src/lib/tema.js. Es un archivo aparte (no inline) por la CSP de la app.
(function () {
  try {
    var e = localStorage.getItem("nai:tema");
    var oscuro = e === "dark" || (e !== "light" && matchMedia("(prefers-color-scheme: dark)").matches);
    document.documentElement.dataset.theme = oscuro ? "dark" : "light";
  } catch (x) { document.documentElement.dataset.theme = "light"; }
})();
