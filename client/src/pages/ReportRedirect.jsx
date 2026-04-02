import { Navigate, useParams } from "react-router-dom";

export default function ReportRedirect() {
  const { id } = useParams();
  return <Navigate to={`/reports/${id}/preview`} replace />;
}
