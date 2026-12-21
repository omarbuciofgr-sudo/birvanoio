import { Navigate, useParams } from "react-router-dom";
import AgentsFsboPage from "@/pages/AgentsFsboPage";
import OwnerAudiencePage from "@/pages/OwnerAudiencePage";

export default function RealEstateAudience() {
  const { audience } = useParams();
  if (audience === "agents") return <AgentsFsboPage />;
  if (audience === "property-managers" || audience === "investors") {
    return <OwnerAudiencePage audience={audience} />;
  }
  return <Navigate to="/" replace />;
}