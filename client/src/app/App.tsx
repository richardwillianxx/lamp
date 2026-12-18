import { useEffect } from "react";
import { Center, Loader, useMantineColorScheme } from "@mantine/core";
import { AuthScreen } from "../features/auth/AuthScreen";
import { useSession } from "../features/auth/useSession";
import { Shell } from "./Shell";

/** Porta de entrada: decide entre login e o app, e aplica o tema escolhido no perfil. */
export default function App() {
  const session = useSession();
  const { state } = session;
  const { setColorScheme } = useMantineColorScheme();
  const theme = state.status === "signed-in" ? state.user.theme : null;

  useEffect(() => {
    if (theme) setColorScheme(theme === "system" ? "auto" : theme);
  }, [theme, setColorScheme]);

  if (state.status === "loading") return <Center h="100dvh"><Loader type="dots" /></Center>;
  if (state.status === "anonymous") return <AuthScreen onLogin={session.signedIn} />;
  return <Shell user={state.user} onProfile={session.updateProfile} onLogout={session.logout} onLogoutEverywhere={session.logoutEverywhere} />;
}
