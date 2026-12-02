import "../styles/main.scss";
import { Burger } from "./components/Burger.js";
import { ThemeToggle } from "./components/ThemeToggle.js";
import { i18n } from "./core/i18n.js";
import { CatalogPage } from "./pages/CatalogPage.js";
import { DetailsPage } from "./pages/DetailsPage.js";
import { EnrollmentPage } from "./pages/EnrollmentPage.js";
import { HomePage } from "./pages/HomePage.js";

// Each HTML page declares <body data-page="..."> and gets its own controller
const pages = {
  home: HomePage,
  catalog: CatalogPage,
  details: DetailsPage,
  enrollment: EnrollmentPage,
};

// Static texts first (data-i18n keys -> src/i18n/en.json), then components and page logic
i18n.apply();
ThemeToggle.init();
Burger.init();

const PageController = pages[document.body.dataset.page];
const root = document.getElementById("main");
if (PageController && root) {
  new PageController(root);
}
