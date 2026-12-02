import "@/App.css";
import { Stage } from "@/Stage";
import AppStoreShots from "@/AppStoreShots";

function App() {
  if (window.location.pathname.replace(/\/$/, "") === "/app-store-screenshots") return <AppStoreShots />;
  return <Stage />;
}

export default App;
