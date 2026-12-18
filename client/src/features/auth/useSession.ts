import { useCallback, useEffect, useState } from "react";
import { setUnauthorizedListener } from "../../shared/api/http";
import type { Theme, User } from "../../entities/types";
import { authApi } from "./authApi";

export type SessionState = { status: "loading" } | { status: "anonymous" } | { status: "signed-in"; user: User };

/** Quem está logado. Cai para "anonymous" sozinho se a API responder 401. */
export function useSession() {
  const [state, setState] = useState<SessionState>({ status: "loading" });

  useEffect(() => {
    setUnauthorizedListener(() => setState({ status: "anonymous" }));
    authApi.me().then((r) => setState({ status: "signed-in", user: r.user })).catch(() => setState({ status: "anonymous" }));
  }, []);

  const signedIn = useCallback((user: User) => setState({ status: "signed-in", user }), []);

  const logout = useCallback(async () => {
    await authApi.logout().catch(() => {});
    setState({ status: "anonymous" });
  }, []);

  const logoutEverywhere = useCallback(async () => {
    await authApi.logoutEverywhere();
    setState({ status: "anonymous" });
  }, []);

  const setTheme = useCallback(async (theme: Theme) => {
    localStorage.setItem("lampada-theme", theme);
    const r = await authApi.setTheme(theme);
    setState({ status: "signed-in", user: r.user });
  }, []);

  return { state, signedIn, logout, logoutEverywhere, setTheme };
}
