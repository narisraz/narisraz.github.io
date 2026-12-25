# narisraz.github.io

Personal portfolio: a static page (HTML, CSS, JavaScript, no build step, no library). Pushing to `master` publishes it.

- `app.js`: the letters menu and the five live demos
- `service-worker.js`: removes the cache left by the 2018 site
- `partage.png`: image shown when the link is shared
- Visits: `suis()` in `app.js` sends anonymous events to PostHog (`produit = portfolio`), only from narisraz.github.io. No cookie, no library. Open `/?moi` once to leave a browser out of the count.
