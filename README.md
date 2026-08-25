# AgenticForms — frontend

Interface web d’**AgenticForms** : landing, auth, dashboard, builder de formulaires, aperçu / lien public `/t/{id}`, résultats, espace admin.

Stack : **React 19**, **TypeScript**, **Vite**, **Tailwind CSS**, React Router. Intégrations côté UI : Stripe Elements, reCAPTCHA, etc.

---

## Prérequis

- Node.js 20+ (22 recommandé si tu suis les engines des deps)
- npm
- Une API backend qui tourne (souvent via Docker Compose du dépôt **infra**)

---

## Lancer avec Docker (recommandé)

C’est le mode que j’utilise pour la démo et les tests « comme en prod » (build Nginx) :

```bash
# depuis agenticform-infra
docker compose build frontend --no-cache
docker compose up -d frontend
```

App : **http://localhost:5173**

Les variables `VITE_*` sont injectées **au build** de l’image (voir `docker-compose.yml` + `.env`). Un changement d’URL API = rebuild frontend.

---

## Lancer en mode dev (Vite)

Utile pour itérer vite sur l’UI :

```bash
npm ci
npm run dev
```

Par défaut Vite sert sur le port 5173. Il faut que le backend réponde (souvent `http://localhost:8080`) et que `VITE_BACKEND_URL` / le proxy soient cohérents.

Scripts :

| Commande | Rôle |
|----------|------|
| `npm run dev` | Serveur de développement |
| `npm run build` | `tsc` + bundle production |
| `npm run preview` | Prévisualiser le build |
| `npm run lint` | ESLint |

---

## Structure (simplifiée)

```
src/
  api/              # appels HTTP vers le backend
  auth/             # contexte session
  components/
    builder/        # éditeur (champs, pages, login, paiement, scheduling…)
    dashboard/      # espace connecté, admin, résultats
    public/         # formulaire publié /t/{id}
  forms/            # mapping document, logique, calculs
  workspace/        # contexte workspace
```

Pages notables :

- Éditeur : `/dashboard/forms/:id/edit`
- Formulaire public : `/t/:id`
- Résultats : `/dashboard/forms/:id/results`

---

## Ce qui est dans le MVP / ce qui ne l’est pas

**Dans le MVP** : auth, builder multi-pages (login, couverture, questions, paiement, calendrier, revoir, merci), publication, soumissions, résultats / CSV, admin, contact.

**Volontairement limité** (flags / « Bientôt ») : Agent IA, Analytics avancés, certains workflows, une partie du catalogue en `stub` (blocs d’affichage avancés). Ce n’est pas un oubli : c’est le périmètre CDA.

---

## Console navigateur — bruits connus en local

Sur `/t/{id}` en navigation privée, un **`401` sur `/api/auth/me`** est **normal** : l’app vérifie s’il y a une session dashboard ; sans cookie, le serveur répond « non connecté ». Ça n’empêche pas de remplir le formulaire public.

Les warnings **Stripe** (HTTP, Apple Pay, ancienne API Elements) sont attendus en `localhost` sans HTTPS.

---

## Variables d’environnement (build)

| Variable | Rôle |
|----------|------|
| `VITE_BACKEND_URL` | Origine de l’API (ex. `http://localhost:8080`) |
| `VITE_API_BASE_URL` | Préfixe API (souvent `/api`) |
| `VITE_RECAPTCHA_SITE_KEY` | Clé site reCAPTCHA |
| `VITE_UNSPLASH_ACCESS_KEY` | Optionnel (images couverture) |

En Docker, elles viennent du `.env` de l’infra au moment du `docker compose build`.

---

## CI

Le workflow GitHub du dépôt frontend enchaîne en général lint + build. Les tests automatisés UI ne sont pas le cœur du projet : la validation repose aussi sur un jeu d’essai manuel (documenté dans le dossier technique).

---

## Auteur

Ilyaas Abdoul Azis — frontend AgenticForms · CDA / NEXA · 2025–2026.
