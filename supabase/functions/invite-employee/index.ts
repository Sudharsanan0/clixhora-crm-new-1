import { createClient } from "npm:@supabase/supabase-js@2";
import {
  handleInviteEmployee,
  parseAllowedOrigins,
  type InviteAdminClient,
  type InviteAnonClient,
  type InviteCallerClient,
} from "./handler.ts";

Deno.serve(async (req: Request) => {
  const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
  const supabaseAnonKey =
    Deno.env.get("SUPABASE_ANON_KEY") ??
    Deno.env.get("SUPABASE_PUBLISHABLE_KEY") ??
    "";
  const supabaseServiceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  const siteUrl = Deno.env.get("SITE_URL") ?? "http://localhost:5173";
  const allowedOrigins = parseAllowedOrigins(Deno.env.get("ALLOWED_ORIGINS"));

  if (!supabaseUrl || !supabaseAnonKey || !supabaseServiceRoleKey) {
    throw new Error("Missing required Supabase Edge Function environment secrets");
  }

  return await handleInviteEmployee(req, {
    siteUrl,
    allowedOrigins,
    createCallerClient(authHeader: string): InviteCallerClient {
      return createClient(supabaseUrl, supabaseAnonKey, {
        global: { headers: { Authorization: authHeader } },
        auth: { persistSession: false, autoRefreshToken: false },
      }) as unknown as InviteCallerClient;
    },
    createAdminClient(): InviteAdminClient {
      return createClient(supabaseUrl, supabaseServiceRoleKey, {
        auth: { persistSession: false, autoRefreshToken: false },
      }) as unknown as InviteAdminClient;
    },
    createAnonClient(): InviteAnonClient {
      return createClient(supabaseUrl, supabaseAnonKey, {
        auth: { persistSession: false, autoRefreshToken: false },
      }) as unknown as InviteAnonClient;
    },
  });
});
