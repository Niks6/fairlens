import axios from "axios";
import { getAuth } from "firebase/auth";

const BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:8000";

const api = axios.create({ baseURL: BASE_URL });

api.interceptors.request.use(async (config) => {
  const user = getAuth().currentUser;
  if (user) {
    const token = await user.getIdToken();
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export async function startAudit({
  file,
  protectedAttributes,
  labelColumn,
  favorableLabel,
  useCase,
  organizationName,
  proxyThreshold = 0.5,
}) {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("protected_attributes", JSON.stringify(protectedAttributes));
  formData.append("label_column", labelColumn);
  formData.append("favorable_label", String(favorableLabel));
  formData.append("use_case", useCase);
  formData.append("organization_name", organizationName);
  formData.append("proxy_threshold", String(proxyThreshold));
  const { data } = await api.post("/audit/start", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return data;
}

export async function getAudit(auditId) {
  const { data } = await api.get(`/audit/${auditId}`);
  return data;
}

export async function listAudits() {
  const { data } = await api.get("/audit/list/all");
  return data;
}

export async function applyFix({ file, protectedAttribute, labelColumn, fixType, auditId }) {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("protected_attribute", protectedAttribute);
  formData.append("label_column", labelColumn);
  formData.append("fix_type", fixType);
  formData.append("audit_id", auditId);
  const { data } = await api.post("/fix/apply", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return data;
}

export async function getFixRecommendations(auditId) {
  const { data } = await api.get(`/fix/recommendations/${auditId}`);
  return data;
}

export async function downloadCertificate(auditId) {
  const response = await api.get(`/certificate/${auditId}`, { responseType: "blob" });
  const url = URL.createObjectURL(new Blob([response.data], { type: "application/pdf" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `fairlens-certificate-${auditId}.pdf`;
  a.click();
  URL.revokeObjectURL(url);
}
