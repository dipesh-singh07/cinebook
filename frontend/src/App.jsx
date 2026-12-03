import { lazy, Suspense } from "react";
import { Toaster } from "react-hot-toast";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import ErrorBoundary from "./components/ErrorBoundary";
import { AdminRoute, ProtectedRoute } from "./components/ProtectedRoute";
import { AuthProvider } from "./context/AuthContext";
import { BookingProvider } from "./context/BookingContext";
import MainLayout from "./layouts/MainLayout";
import HomePage from "./pages/HomePage";
import LoginPage from "./pages/LoginPage";
import MovieDetailsPage from "./pages/MovieDetailsPage";
import NotFoundPage from "./pages/NotFoundPage";
import RegisterPage from "./pages/RegisterPage";
import ShowtimesPage from "./pages/ShowtimesPage";

const SeatSelectionPage = lazy(() => import("./pages/SeatSelectionPage"));
const MyBookingsPage = lazy(() => import("./pages/MyBookingsPage"));
const AdminDashboardPage = lazy(() => import("./pages/AdminDashboardPage"));

const PageLoader = () => (
  <div className="container" style={{ paddingTop: "2rem" }}>
    <div className="skeleton-box" style={{ height: 420, borderRadius: "var(--radius-xl)" }} />
  </div>
);

const App = () => {
  return (
    <BrowserRouter>
      <ErrorBoundary>
        <AuthProvider>
          <BookingProvider>
            <MainLayout>
              <Suspense fallback={<PageLoader />}>
                <Routes>
                  <Route path="/" element={<HomePage />} />
                  <Route path="/movies/:id" element={<MovieDetailsPage />} />
                  <Route path="/movies/:id/showtimes" element={<ShowtimesPage />} />
                  <Route path="/shows/:showId/seats" element={<SeatSelectionPage />} />
                  <Route path="/login" element={<LoginPage />} />
                  <Route path="/register" element={<RegisterPage />} />
                  <Route
                    path="/my-bookings"
                    element={
                      <ProtectedRoute>
                        <MyBookingsPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/admin"
                    element={
                      <AdminRoute>
                        <AdminDashboardPage />
                      </AdminRoute>
                    }
                  />
                  <Route path="*" element={<NotFoundPage />} />
                </Routes>
              </Suspense>
            </MainLayout>
            <Toaster
              position="bottom-right"
              toastOptions={{
                style: {
                  background: "#181A20",
                  color: "#FFFFFF",
                  border: "1px solid rgba(255, 255, 255, 0.14)",
                },
              }}
            />
          </BookingProvider>
        </AuthProvider>
      </ErrorBoundary>
    </BrowserRouter>
  );
};

export default App;
