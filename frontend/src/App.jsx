
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  useParams,
} from "react-router-dom";

import CMLogin from "../src/pages/CMLogin";
import CMDashboard from "../src/pages/CMDashboard";
import CMLayout from "../src/components/cm/CMLayout";
import CollegePage from "../src/pages/CollegePage";

import "./index.css";

function CollegeInformation() {
  return <div className="p-8">College Information</div>;
}

function Achievements() {
  return <div className="p-8">Achievements</div>;
}

function GalleryManager() {
  return <div className="p-8">Gallery Manager</div>;
}

function LegacyCollegeRedirect() {
  const { slug } = useParams();
  return <Navigate to={`/${slug}`} replace />;
}

function App() {
  return (
    <BrowserRouter>
      <Routes>

        {/* PUBLIC COLLEGE WEBSITE */}
        <Route
          path="/:slug"
          element={<CollegePage />}
        />
        <Route
          path="/college/:slug"
          element={<LegacyCollegeRedirect />}
        />

        {/* CM LOGIN */}
        <Route
          path="/cm/login"
          element={<CMLogin />}
        />

        {/* PROTECTED CM DASHBOARD */}
        <Route element={<CMLayout />}>
          <Route
            path="/cm/dashboard"
            element={<CMDashboard />}
          />

          <Route
            path="/cm/college-information"
            element={<CollegeInformation />}
          />

          <Route
            path="/cm/achievements"
            element={<Achievements />}
          />

          <Route
            path="/cm/gallery"
            element={<GalleryManager />}
          />
        </Route>

        {/* DEFAULT ROUTE */}
        <Route
          path="/"
          element={<Navigate to="/cm/login" replace />}
        />

        {/* UNKNOWN URL */}
        <Route
          path="*"
          element={
            <div className="min-h-screen flex items-center justify-center">
              <h1 className="text-2xl font-bold">
                Page Not Found
              </h1>
            </div>
          }
        />

      </Routes>
    </BrowserRouter>
  );
}

export default App;
