import type { ReactElement } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { GoogleOAuthProvider } from "@react-oauth/google";
import { AuthProvider } from "./auth/AuthContext";
import ProtectedRoute from "./auth/ProtectedRoute";
import RequireRole, { HomeRedirect } from "./auth/RequireRole";
import { ALL_NAV_ITEMS } from "./config/navigation";
import AppLayout from "./layouts/AppLayout";
import LoginPage from "./pages/LoginPage";
import ForgotPass from "./pages/ForgotPass";
import SetupPage from "./pages/SetupPage";
import StaffPage from "./pages/staff/StaffPage";
import { StoreProvider } from "./stores/StoreContext";
import DashboardPage from "./pages/dashboard/DashboardPage";
import PosPage from "./pages/pos/PosPage";
import SalesPage from "./pages/sales/SalesPage";  
import ProductsPage from "./pages/products/ProductsPage";
import InventoryPage from "./pages/inventory/InventoryPage";
import {
  AiInsightsPage,
  PaymentsPage,
} from "./pages/placeholders";


const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined;

const PAGES: Record<string, ReactElement> = {
  "/dashboard": <DashboardPage />,
  "/products": <ProductsPage />,
  "/inventory": <InventoryPage />,
  "/pos": <PosPage />,
  "/sales": <SalesPage />,
  "/ai-insights": <AiInsightsPage />,
  "/staff": <StaffPage />,
  "/payments": <PaymentsPage />,
};

export default function App() {
  const app = (
    <BrowserRouter>
      <AuthProvider>
        <StoreProvider>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/forgot-password" element={<ForgotPass />} />

            <Route element={<ProtectedRoute />}>
              <Route path="/setup" element={<SetupPage />} />
              <Route element={<AppLayout />}>
                <Route index element={<HomeRedirect />} />
                {ALL_NAV_ITEMS.map((item) => (
                  <Route
                    key={item.path}
                    path={item.path}
                    element={<RequireRole roles={item.roles}>{PAGES[item.path]}</RequireRole>}
                  />
                ))}
              </Route>
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </StoreProvider>
      </AuthProvider>
    </BrowserRouter>
  );

  return googleClientId ? <GoogleOAuthProvider clientId={googleClientId}>{app}</GoogleOAuthProvider> : app;
}