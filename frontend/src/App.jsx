import { Routes, Route, Navigate } from "react-router-dom";
import Layout from "./components/layout/Layout";
import Home from "./pages/Home";
import NewAudit from "./pages/NewAudit";
import AuditResults from "./pages/AuditResults";
import Monitor from "./pages/Monitor";
import Dashboard from "./pages/Dashboard";
import { AuthProvider } from "./hooks/useAuth";

export default function App() {
  return (
    <AuthProvider>
      <Layout>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/audit/new" element={<NewAudit />} />
          <Route path="/audit/:auditId" element={<AuditResults />} />
          <Route path="/monitor" element={<Monitor />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Layout>
    </AuthProvider>
  );
}
