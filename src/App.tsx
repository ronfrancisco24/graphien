import { Navigate, Route, Routes } from "react-router";
import { Layout } from "./components/Layout";
import { DesktopBridge } from "./features/desktop/DesktopBridge";
import { TodayPage } from "./features/today/TodayPage";
import { LibraryPage } from "./features/library/LibraryPage";
import { PiecePage } from "./features/library/PiecePage";
import { EditPiecePage } from "./features/library/EditPiecePage";
import { ProjectsPage } from "./features/projects/ProjectsPage";
import { ProjectPage } from "./features/projects/ProjectPage";
import { VocabularyPage } from "./features/vocabulary/VocabularyPage";
import { ReadingPage } from "./features/reading/ReadingPage";
import { LessonsPage } from "./features/lessons/LessonsPage";
import { GoalsPage } from "./features/goals/GoalsPage";
import { SettingsPage } from "./features/settings/SettingsPage";

export default function App() {
  return (
    <>
      <DesktopBridge />
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Navigate to="/today" replace />} />
          <Route path="today" element={<TodayPage />} />
          <Route path="library" element={<LibraryPage />} />
          <Route path="library/:pieceId" element={<PiecePage />} />
          <Route path="library/:pieceId/edit" element={<EditPiecePage />} />
          <Route path="projects" element={<ProjectsPage />} />
          <Route path="projects/:projectId" element={<ProjectPage />} />
          <Route path="vocabulary" element={<VocabularyPage />} />
          <Route path="reading" element={<ReadingPage />} />
          <Route path="lessons" element={<LessonsPage />} />
          <Route path="goals" element={<GoalsPage />} />
          <Route path="settings" element={<SettingsPage />} />
        </Route>
      </Routes>
    </>
  );
}
