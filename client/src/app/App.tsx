import { AuthScreen } from "../features/auth/AuthScreen";
import { useSession } from "../features/auth/useSession";
import { useTheme } from "../features/settings/useTheme";
import { HomeScreen } from "./HomeScreen";

/** Porta de entrada: decide entre login e a tela principal. */
export default function App() {
  const session = useSession();
  const { state } = session;
  useTheme(state.status === "signed-in" ? state.user.theme : null);

  if (state.status === "loading") return <div className="app" />;
  if (state.status === "anonymous") return <AuthScreen onLogin={session.signedIn} />;
  return (
    <HomeScreen user={state.user} onTheme={session.setTheme} onLogout={session.logout} onLogoutEverywhere={session.logoutEverywhere} />
  );
}
