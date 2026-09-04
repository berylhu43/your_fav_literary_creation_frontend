import { Routes, Route } from "react-router-dom";
import { AppLayout } from "@/components/layout/AppLayout";
import { RequireAuth } from "@/components/RequireAuth";
import { HomePage } from "@/pages/HomePage";
import { RecommendationsPage } from "@/pages/RecommendationsPage";
import { LoginPage } from "@/pages/LoginPage";
import { MyRecordsPage } from "@/pages/MyRecordsPage";
import { WorkDetailPage } from "@/pages/WorkDetailPage";
import { DiscoveryPage } from "@/pages/DiscoveryPage";
import { ArtistDetailPage } from "@/pages/ArtistDetailPage";
import { NotFoundPage } from "@/pages/NotFoundPage";

export default function App() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route index element={<HomePage />} />
        <Route
          path="recommendations"
          element={
            <RequireAuth>
              <RecommendationsPage />
            </RequireAuth>
          }
        />
        <Route path="discovery" element={<DiscoveryPage />} />
        <Route path="work/:id" element={<WorkDetailPage />} />
        <Route path="artist/:id" element={<ArtistDetailPage />} />

        <Route
          path="records"
          element={
            <RequireAuth>
              <MyRecordsPage />
            </RequireAuth>
          }
        />

        <Route path="login" element={<LoginPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
