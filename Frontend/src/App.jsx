import { BrowserRouter } from "react-router-dom";
import AppRoutes from "./routes/AppRoutes";
import { AuthProvider } from "./context/AuthContext";
import { ClassDataProvider } from "./context/ClassDataContext";

function App() {
  return (
    <AuthProvider>
      <ClassDataProvider>
        <BrowserRouter>
          <AppRoutes />
        </BrowserRouter>
      </ClassDataProvider>
    </AuthProvider>
  );
}

export default App;