import { createContext, useCallback, useContext, useState } from "react";

interface TeamKeyContextValue {
  teamKey: string | null;
  setTeamKey: (key: string) => void;
  clearTeamKey: () => void;
  hasKey: boolean;
}

const TeamKeyContext = createContext<TeamKeyContextValue>({
  teamKey: null,
  setTeamKey: () => {},
  clearTeamKey: () => {},
  hasKey: false,
});

export function TeamKeyProvider({ children }: { children: React.ReactNode }): React.ReactElement {
  const [teamKey, setTeamKeyState] = useState<string | null>(null);

  const setTeamKey = useCallback((key: string) => {
    setTeamKeyState(key);
  }, []);

  const clearTeamKey = useCallback(() => {
    setTeamKeyState(null);
  }, []);

  return (
    <TeamKeyContext.Provider value={{ teamKey, setTeamKey, clearTeamKey, hasKey: teamKey !== null }}>
      {children}
    </TeamKeyContext.Provider>
  );
}

export function useTeamKey(): TeamKeyContextValue {
  return useContext(TeamKeyContext);
}
