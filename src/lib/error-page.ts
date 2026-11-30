export function renderErrorPage(): string {
  return `<!doctype html>
<html lang="fr">
  <head>
    <meta charset="utf-8" />
    <title data-fr="Cette page ne s'est pas chargée" data-en="This page didn't load">Cette page ne s'est pas chargée</title>
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <style>
      body { font: 15px/1.5 system-ui, -apple-system, sans-serif; background: #fafafa; color: #111; display: grid; place-items: center; min-height: 100vh; margin: 0; padding: 1.5rem; }
      .card { max-width: 28rem; width: 100%; text-align: center; padding: 2rem; }
      h1 { font-size: 1.25rem; margin: 0 0 0.5rem; }
      p { color: #4b5563; margin: 0 0 1.5rem; }
      .actions { display: flex; gap: 0.5rem; justify-content: center; flex-wrap: wrap; }
      a, button { padding: 0.5rem 1rem; border-radius: 0.375rem; font: inherit; cursor: pointer; text-decoration: none; border: 1px solid transparent; }
      .primary { background: #111; color: #fff; }
      .secondary { background: #fff; color: #111; border-color: #d1d5db; }
    </style>
  </head>
  <body>
    <div class="card">
      <h1 data-fr="Cette page ne s'est pas chargée" data-en="This page didn't load">Cette page ne s'est pas chargée</h1>
      <p data-fr="Une erreur est survenue. Vous pouvez réessayer ou revenir à l'accueil." data-en="Something went wrong on our end. You can try refreshing or head back home.">Une erreur est survenue. Vous pouvez réessayer ou revenir à l'accueil.</p>
      <div class="actions">
        <button class="primary" data-fr="Réessayer" data-en="Try again" onclick="location.reload()">Réessayer</button>
        <a class="secondary" data-fr="Retour à l'accueil" data-en="Go home" href="/">Retour à l'accueil</a>
      </div>
    </div>
    <script>
      try {
        const saved = JSON.parse(localStorage.getItem("quoreich-lang") || "{}");
        const lang = saved.state?.lang === "en" ? "en" : "fr";
        document.documentElement.lang = lang;
        document.querySelectorAll("[data-" + lang + "]").forEach((element) => {
          element.textContent = element.getAttribute("data-" + lang);
        });
      } catch {
        // The French fallback is already rendered.
      }
    </script>
  </body>
</html>`;
}
