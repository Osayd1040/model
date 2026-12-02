import { useQuery } from "@tanstack/react-query";
import { authClient } from "./auth-client";
import { request } from "./api";

export function useIdentity() {
  const session = authClient.useSession();
  const role = useQuery({
    queryKey: ["session-role", session.data?.session.id ?? "anonymous"],
    queryFn: ({ signal }) =>
      request<{ id: string; admin: boolean }>("/api/private/me", { signal }),
    enabled: !!session.data,
    staleTime: 0,
    gcTime: 0,
  });
  return {
    session: session.data,
    pending: session.isPending || (!!session.data && role.isPending),
    error: session.error || (session.data ? role.error : null),
    admin: !!session.data && role.data?.admin === true,
    name: session.data?.user.name ?? "",
    refetch: () => {
      void session.refetch();
      void role.refetch();
    },
  };
}
