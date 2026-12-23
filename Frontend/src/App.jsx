import { BrowserRouter } from "react-router-dom";
import AppRoutes from "./routes/AppRoutes";
import { AuthProvider } from "./context/AuthContext";
import { ClassDataProvider } from "./context/ClassDataContext";
import { ThemeProvider } from "./context/ThemeContext";

function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <ClassDataProvider>
          <BrowserRouter>
            <AppRoutes />
          </BrowserRouter>
        </ClassDataProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
