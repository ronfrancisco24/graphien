import { Navigate, Route, Routes } from "react-router";
import { Layout } from "./components/Layout";
import { TodayPage } from "./features/today/TodayPage";
import { LibraryPage } from "./features/library/LibraryPage";
import { VocabularyPage } from "./features/vocabulary/VocabularyPage";
import { ReadingPage } from "./features/reading/ReadingPage";
import { GoalsPage } from "./features/goals/GoalsPage";
import { SettingsPage } from "./features/settings/SettingsPage";

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Navigate to="/today" replace />} />
        <Route path="today" element={<TodayPage />} />
        <Route path="library" element={<LibraryPage />} />
        <Route path="vocabulary" element={<VocabularyPage />} />
        <Route path="reading" element={<ReadingPage />} />
        <Route path="goals" element={<GoalsPage />} />
        <Route path="settings" element={<SettingsPage />} />
      </Route>
    </Routes>
  );
}
