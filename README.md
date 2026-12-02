# Success IT School — Online IT Courses Catalog (Topic 5)

Multi-page site (Home, Courses, Course details, Enrollment) built with Vite + EJS partials,
SCSS (7-1, BEM) and vanilla JS classes. All course data comes from a local **json-server**.

[API documentation](./api/API_MAP.md)

## Quick start
```bash
npm install
npm run dev:vite
```
- App: http://localhost:5173
- API: http://localhost:5174

`npm run dev:vite` starts Vite and json-server together. To run only the API:

```bash
npx json-server --watch api/db.json --routes api/routes.json --port 5174
```

Topic 5 endpoints (rewritten by `api/routes.json`, query params are passed through):

| Endpoint | Used for |
| --- | --- |
| `GET /topic5/courses?q=&category=&level=&formats_like=&durationGroup=&_sort=&_order=&_page=&_limit=` | catalog list (total in `X-Total-Count`) |
| `GET /topic5/courses/:id` · `PATCH /topic5/courses/:id` | course details · likes |
| `GET /topic5/reviews?courseId=:id` | course reviews |
| `GET /topic5/instructors/:id` | course instructor |
| `POST /topic5/enrollments` | enrollment form |

## LAB 4 – implemented functionality

**Required part**
- `src/js/api/http.js` – axios instance (base URL, timeout, array params serializer, error interceptor → `ApiError`).
- Class-based code: `ItemService` (generic CRUD + cache) → `CourseService`; `ListView`; `Paginator`;
  `HashRouter`; `FormValidator`; `LikeButton`; page controllers in `src/js/pages/`.
- Courses page: search (debounced), filters (direction, level, format, duration), quick category buttons,
  sorting (popularity, rating, newest, price ↑/↓) and numbered pagination (6 per page).
  Filtering/sorting/pagination is done by json-server; state lives in the URL hash and a `Store`.
- Enrollment form with validation: `required`, `pattern` (names, phone, email), `min`/`max` (age, start date),
  `minlength`/`maxlength`; custom accessible messages (`aria-invalid`, `aria-describedby`, focus on first error).
  Draft is autosaved to `localStorage`; on submit data is `POST`ed to `/topic5/enrollments`
  and the result is also stored in `localStorage` (`sits:enrollments`).

**Additional part**
- Request cache (`src/js/core/cache.js`): in-memory `Map` + `localStorage`, TTL 60 s, invalidated after writes.
- Loading skeletons/spinners, error states with "Try again", empty states, toasts.
- Hash router without libraries: `courses.html#/list?q=js&category=python&page=2`,
  `details.html#/item/1`, `enrollment.html#/enroll/1?plan=installment`. Back/forward restores filters.

**Bonus**
- Like button on cards and course page with optimistic UI: the counter changes instantly,
  `PATCH` is sent in the background, and on error the previous value is restored with a notification.
  To see the rollback, stop json-server and click ♥.

**Dark theme**
- Toggle (☾/☀) in the header of every page. Choice is saved in `localStorage` (`sits:theme`);
  without a saved choice the site follows the OS `prefers-color-scheme`.
- Palettes `$theme-light` / `$theme-dark` live in `abstracts/_variables.scss` and are emitted as CSS custom
  properties in `themes/_default.scss`; `$color-*` SCSS variables point to `var(--color-*)`.
  Colour helpers `fade()`, `tint()`, `shade()`, `blend()` use CSS `color-mix()` so they work with runtime variables.
- `partials/themeInit.ejs` applies the theme before first paint (no light flash).

**i18n preparation (LAB 2 bonus)**
- Text nodes are marked with keys: `data-i18n="catalog.title"`, plus `data-i18n-placeholder`,
  `data-i18n-aria-label`, `data-i18n-alt` for attributes (all 4 pages and the EJS partials).
- The dictionary lives separately in `src/i18n/en.json`; the English text stays in the HTML as a fallback.
- `js/core/i18n.js` – class `I18n`: `t("a.b.c", {param})` (dot-path lookup + `{param}` interpolation,
  falls back to the key) and `apply(root)`, called once in `main.js`. Dynamic labels
  (burger "Open/Close menu", theme toggle) also come from the dictionary via `i18n.t()`.
  A second language = one more JSON file registered in `DICTIONARIES`.

**Animation system (LAB 3 additional part)**
- `base/_animations.scss` – `@keyframes appear` (fade + lift + scale), `fade`, `slide`
  (direction via the `--slide-from` custom property) and helper classes `.is-appearing`, `.is-fading`, `.is-sliding`.
- Mixin `animate($name, $speed, $delay)` uses the `$duration` map and `$easing` token;
  only `opacity` and `transform` are animated.
- Used in: course cards (`appear` with a 60 ms stagger), loading/error states (`fade`), toasts and the
  mobile menu (`slide`), module accordion (`slide`), course page content (`fade`), enrollment success (`appear`).
- `prefers-reduced-motion` turns the animations off (base reset).

**Own grid mixins (LAB 3 bonus)**
- `grid-row($gutter)` – flex row with wrap and negative `margin-inline` of half the gutter;
  `grid-col($span, $total: 12, $gutter)` – width as a fraction of 12 columns with half-gutter padding.
- `.courses-grid` (`layout/_grid.scss`): `grid-col(12)` on mobile, `grid-col(6)` from 768px
  (2 cards per row next to the filters sidebar), gutters 16px → 24px.
- The list reset uses `:where(ul[class], ol[class])` (zero specificity) so the row's negative margin is not overridden.

## JS structure
```
src/js/
  api/        http.js (axios), endpoints.js
  core/       store.js, router.js, cache.js, format.js, utils.js, i18n.js
  services/   ItemService.js, CourseService.js
  components/ ListView.js, Paginator.js, CourseCard.js, LikeButton.js,
              FormValidator.js, StateMessage.js, Toast.js, Burger.js
  pages/      HomePage.js, CatalogPage.js, DetailsPage.js, EnrollmentPage.js
  main.js     picks a page controller by <body data-page="...">
```

## Scripts Vite
- `npm run dev:vite` – starts Vite + json-server concurrently
- `npm run build:vite` – builds for production
- `npm run preview:vite` – preview build locally
- `npm run lint` – run ESLint

## Scripts Webpack
- `npm run dev:webpack` – starts Webpack + json-server concurrently
- `npm run build:webpack` – builds for production
- `npm run preview:webpack` – preview build locally
- `npm run lint` – run ESLint

## Folder structure
```
public/
src/
  assets/
  styles/        # SCSS 7–1 architecture
    abstracts/   # _variables.scss, _functions.scss, _mixins.scss
    base/        # _reset.scss, _typography.scss, _utilities.scss, _animations.scss
    components/  # _button.scss, _card.scss ...
    layout/      # _grid.scss, _header.scss, _footer.scss
    pages/       # _home.scss, _list.scss, ...
    themes/
    vendors/
    main.scss
  js/
    api/
      http.js        # axios instance
      endpoints.js   # REST endpoints
    core/
      store.js       # minimal state/pubsub
      utils.js
    components/
      # class-based components (ListView, Paginator, etc.)
    pages/
      # controllers per route/page
    main.js
  index.html
vite.config.js
.eslintrc.cjs
DEVLOG.md
Prompts.md
```

---

## LAB 1 – Figma (Web + Mobile), 4 pages (BEGINNER-FRIENDLY)
**Goal:** build simple desktop & mobile mockups and reusable elements.

### Required (6 pts)
1) Colors: pick 3–5 main colors (background, text, accent).  
2) Fonts: define 2 text styles (Headings, Body).  
3) Components: Button (default + hover), Input (default).  
4) Grids: 12-col (desktop ≥1280px), 4-col (mobile 360–390px).  
5) Pages: Design **4 pages** in both desktop & mobile.

### Optional (to 8 pts)
6) Use Auto layout on sections (cards, lists, forms).  
7) Create a small library: buttons, inputs, cards.

### Bonus (to 10–12 pts)
8) Prototype one flow (e.g., Search → Details → Form).  
9) Basic accessibility: check color contrast, add focus state.

**Submit:** Figma view link + short description of pages and chosen colors/fonts.

---

## LAB 2 – HTML & Semantics (skeleton)
- 4 pages with semantic tags (header/nav/main/section/article/aside/footer).
- Accessible images (alt), forms with labels.  
- (+) Extra: server-side templating (EJS/Pug) for repeated parts.

## LAB 3 – SCSS & Responsive
- SCSS 7–1, BEM.
- Mixins & functions (grid, container, rem(), color helpers).
- 3 breakpoints: 360–390 / 768 / ≥1280, responsive images.

## LAB 4 – JS + API (json-server)
- axios-based API client, list + filters + search + sort.
- Pagination (buttons or infinite scroll).
- Form with validation; localStorage cache.
- (+) Optional: hash-router; debounce search; optimistic UI for likes.

---

## Academic honesty / AI usage
- Keep a weekly **DEVLOG.md** and **Prompts.md** if AI was used.
- Unique prefixes in class/selectors encouraged to reduce plagiarism.
