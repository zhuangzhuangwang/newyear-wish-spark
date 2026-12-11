import { BrowserRouter, Link, Navigate, Route, Routes } from "react-router";
import { CreateCalendarPage } from "./pages/CreateCalendarPage";
import { FriendCalendarPage } from "./pages/FriendCalendarPage";
import { OwnerCalendarPage } from "./pages/OwnerCalendarPage";
import { AppShell } from "./components/common/AppShell";

function NotFoundPage() {
  return <AppShell compact><main className="page-message"><p className="mw-eyebrow">THAT DOOR ISN’T HERE</p><h1>We couldn’t find this page.</h1><p>Let’s head back to the beginning.</p><Link className="mw-button mw-button--gold" to="/">Back home</Link></main></AppShell>;
}

export function AppRoutes({ initialDate }: { initialDate?: string }) {
  return <Routes>
    <Route path="/" element={<CreateCalendarPage initialDate={initialDate} />} />
    <Route path="/create" element={<Navigate to="/" replace />} />
    <Route path="/owner/:id" element={<OwnerCalendarPage />} />
    <Route path="/party/:id" element={<FriendCalendarPage />} />
    <Route path="*" element={<NotFoundPage />} />
  </Routes>;
}

export function App({ initialDate }: { initialDate?: string }) {
  return <BrowserRouter><AppRoutes initialDate={initialDate} /></BrowserRouter>;
}
