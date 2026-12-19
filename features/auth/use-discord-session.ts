import { useCallback, useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import type { DiscordUser } from "@/types/domain";
import { supabase } from "@/lib/supabase/client";
import { logger } from "@/lib/logger";
import { extractDiscordUser } from "@/lib/discord-profile";
import { setApiUserId } from "@/lib/http";

export function useDiscordSession() {
  const [user, setUser] = useState<DiscordUser | null>(null);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [isLoadingAuth, setIsLoadingAuth] = useState(true);
  useEffect(() => {
    const applySession = (session: Session | null) => {
      if (session?.user) {
        const discordUser = extractDiscordUser(session.user);
        setUser(discordUser);
        setApiUserId(discordUser.id);
        setIsLoggedIn(true);
      } else {
        setUser(null);
        setApiUserId(null);
        setIsLoggedIn(false);
      }
      setIsLoadingAuth(false);
    };

    supabase.auth.getSession().then(({ data }: { data: { session: Session | null } }) => {
      applySession(data.session);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event: string, session: Session | null) => {
      applySession(session);
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  const loginDiscord = useCallback(async () => {
    try {
      await supabase.auth.signInWithOAuth({
        provider: "discord",
        options: {
          redirectTo:
            typeof window !== "undefined"
              ? `${window.location.origin}/auth/callback`
              : undefined,
        },
      });
    } catch (err) {
      logger.error("Discord login error:", err);
    }
  }, []);

  const logoutDiscord = useCallback(async () => {
    try {
      await supabase.auth.signOut();
      setUser(null);
      setApiUserId(null);
      setIsLoggedIn(false);
    } catch (err) {
      logger.error("Logout error:", err);
    }
  }, []);


  return { user, setUser, isLoggedIn, isLoadingAuth, loginDiscord, logoutDiscord };
}
