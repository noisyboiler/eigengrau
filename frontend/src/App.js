import "@/App.css";
import { Stage } from "@/Stage";
import AppStoreShots from "@/AppStoreShots";
import DownloadZip from "@/DownloadZip";

function App() {
  const path = window.location.pathname.replace(/\/$/, "");
  if (path === "/app-store-screenshots") return <AppStoreShots />;
  if (path === "/download-eigengrau") return <DownloadZip />;
  return <Stage />;
}

export default App;
