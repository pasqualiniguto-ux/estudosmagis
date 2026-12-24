import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes, Navigate } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { StudyProvider } from "@/contexts/StudyContext";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import Index from "./pages/Index";
import Subjects from "./pages/Subjects";
import Auth from "./pages/Auth";
import ResetPassword from "./pages/ResetPassword";
import Dashboard from "./pages/Dashboard";
import Notes from "./pages/Notes";
import LawReadingPage from "./pages/LawReadingPage";
import Exams from "./pages/Exams";
import TopicGoals from "./pages/TopicGoals";
import StudyTrails from "./pages/StudyTrails";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { session, loading } = useAuth();
  if (loading) return <div className="min-h-screen bg-background flex items-center justify-center text-muted-foreground">Carregando...</div>;
  if (!session) return <Navigate to="/auth" replace />;
  return <>{children}</>;
}

function AuthRoute({ children }: { children: React.ReactNode }) {
  const { session, loading } = useAuth();
  if (loading) return null;
  if (session) return <Navigate to="/" replace />;
  return <>{children}</>;
}

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <AuthProvider>
        <StudyProvider>
          <Toaster />
          <Sonner />
          <BrowserRouter>
            <Routes>
              <Route path="/auth" element={<AuthRoute><Auth /></AuthRoute>} />
              <Route path="/reset-password" element={<ResetPassword />} />
              <Route path="/" element={<ProtectedRoute><Index /></ProtectedRoute>} />
              <Route path="/ciclo" element={<Navigate to="/" replace />} />
              <Route path="/materias" element={<ProtectedRoute><Subjects /></ProtectedRoute>} />
              <Route path="/caderno" element={<ProtectedRoute><Notes /></ProtectedRoute>} />
              <Route path="/lei-seca" element={<ProtectedRoute><LawReadingPage /></ProtectedRoute>} />
              <Route path="/provas" element={<ProtectedRoute><Exams /></ProtectedRoute>} />
              <Route path="/assuntos" element={<ProtectedRoute><TopicGoals /></ProtectedRoute>} />
              <Route path="/trilhas" element={<ProtectedRoute><StudyTrails /></ProtectedRoute>} />
              <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </BrowserRouter>
        </StudyProvider>
      </AuthProvider>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
