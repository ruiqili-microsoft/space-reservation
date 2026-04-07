import { createContext, useContext } from "react";

export interface UserInfo {
  name: string;
  email: string;
}

export const UserContext = createContext<UserInfo>({
  name: "Guest",
  email: "guest@example.com",
});

export function useUser(): UserInfo {
  return useContext(UserContext);
}
