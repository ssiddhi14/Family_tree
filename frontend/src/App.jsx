import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

import Signup    from "./pages/Signup";
import Login     from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import CreateTree from "./pages/CreateTree";
import TreeView  from "./pages/TreeView";

function App() {
  const token = localStorage.getItem("token");

  return (
    <BrowserRouter>
      <Routes>

        <Route path="/signup"    element={<Signup />} />
        <Route path="/login"     element={<Login />} />

        <Route
          path="/dashboard"
          element={token ? <Dashboard /> : <Navigate to="/login" />}
        />

        <Route
          path="/create-tree"
          element={token ? <CreateTree /> : <Navigate to="/login" />}
        />

        <Route
          path="/tree/:id"
          element={token ? <TreeView /> : <Navigate to="/login" />}
        />

        {/* Default: logged in → dashboard, logged out → login */}
        <Route
          path="*"
          element={<Navigate to={token ? "/dashboard" : "/login"} />}
        />

      </Routes>
    </BrowserRouter>
  );
}

export default App;
