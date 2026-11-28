import { createBrowserRouter } from "react-router";
import { ProtectedRoute } from "./components/ProtectedRoute";
import { RootLayout } from "./layouts/RootLayout";
import { AuthPage } from "./pages/AuthPage";
import { HomePage } from "./pages/HomePage";
import { HistoryPage } from "./pages/HistoryPage";
import { ProfilePage } from "./pages/ProfilePage";
import { AboutPage } from "./pages/AboutPage";
import { RecipeDetailPage } from "./pages/RecipeDetailPage";
import { SearchRecipe } from "./pages/SearchRecipe";

export const router = createBrowserRouter([
  {
    path: "/",
    Component: RootLayout,
    children: [
      {
        Component: ProtectedRoute,
        children: [
          { index: true, Component: HomePage },
          { path: "history", Component: HistoryPage },
          { path: "profile", Component: ProfilePage },
          { path: "about", Component: AboutPage },
          { path: "recipe/:id", Component: RecipeDetailPage },
          { path: "search", Component: SearchRecipe },
        ],
      },
    ],
  },
  {
    path: "auth",
    Component: AuthPage
  },
]);
