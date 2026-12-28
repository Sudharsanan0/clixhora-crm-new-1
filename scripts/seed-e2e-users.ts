/**
 * Seeds deterministic E2E test users into the LOCAL Supabase stack ONLY.
 *
 * Safety rules:
 * - Refuses to run unless SUPABASE_URL (and API_URL from `supabase status`) is
 *   literally `http://127.0.0.1:54321`.
 * - Reads the local default service key dynamically from `npx supabase status -o env`.
 * - Never contains or commits any real Supabase key or online credential.
 *
 * Run locally or in CI with:
 *   node --experimental-strip-types scripts/seed-e2e-users.ts
 */
import { execSync } from 'node:child_process';
import { createClient } from '@supabase/supabase-js';

const LOCAL_SUPABASE_URL = 'http://127.0.0.1:54321';
const TEST_ORG_ID = '11111111-1111-4111-8111-111111111101'; // Seeded "Test Realty"

// LOCAL TEST ONLY — never used against any online project.
const LOCAL_TEST_PASSWORD = 'LocalE2E-TestOnly-ChangeMe!2026';

type RoleKey = 'owner' | 'admin' | 'sales_executive';
type PortalType = 'admin' | 'employee';

interface SeedUserSpec {
  email: string;
  fullName: string;
  membership: { roleKey: RoleKey; portalType: PortalType } | null;
  platformRole?: 'owner';
}

const E2E_USERS: SeedUserSpec[] = [
  {
    email: 'e2e-owner@clixhora.test',
    fullName: 'E2E Test Owner',
    membership: { roleKey: 'owner', portalType: 'admin' },
  },
  {
    email: 'e2e-admin@clixhora.test',
    fullName: 'E2E Test Admin',
    membership: { roleKey: 'admin', portalType: 'admin' },
  },
  {
    email: 'e2e-employee@clixhora.test',
    fullName: 'E2E Test Employee',
    membership: { roleKey: 'sales_executive', portalType: 'employee' },
  },
  {
    email: 'e2e-nomembership@clixhora.test',
    fullName: 'E2E No Membership User',
    membership: null,
  },
  {
    email: 'e2e-platform-owner@clixhora.test',
    fullName: 'E2E Local Platform Owner',
    membership: null,
    platformRole: 'owner',
  },
];

function assertLocalUrl(url: string | undefined, label: string): void {
  if (url !== LOCAL_SUPABASE_URL) {
    throw new Error(
      `Refusing to seed E2E users: ${label} must be exactly "${LOCAL_SUPABASE_URL}" (got "${url ?? ''}").`,
    );
  }
}

function stripQuotes(value: string): string {
  const trimmed = value.trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1);
  }
  return trimmed;
}

function readLocalSupabaseEnv(): Record<string, string> {
  const raw = execSync('npx supabase status -o env', {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  const env: Record<string, string> = {};
  for (const line of raw.split(/\r?\n/)) {
    const match = /^([A-Z0-9_]+)=(.*)$/.exec(line.trim());
    if (match) {
      env[match[1]] = stripQuotes(match[2]);
    }
  }
  return env;
}

async function main(): Promise<void> {
  if (process.env.SUPABASE_URL !== undefined && process.env.SUPABASE_URL !== '') {
    assertLocalUrl(process.env.SUPABASE_URL, 'SUPABASE_URL');
  }

  const localEnv = readLocalSupabaseEnv();
  const apiUrl = localEnv.API_URL;
  assertLocalUrl(apiUrl, 'API_URL from `npx supabase status -o env`');

  const serviceKey = localEnv.SERVICE_ROLE_KEY || localEnv.SECRET_KEY;
  if (!serviceKey) {
    throw new Error('Missing local SERVICE_ROLE_KEY from `npx supabase status -o env`.');
  }

  const admin = createClient(LOCAL_SUPABASE_URL, serviceKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });

  // Load role IDs for the seeded "Test Realty" organization.
  const { data: roles, error: rolesError } = await admin
    .from('roles')
    .select('id, key')
    .eq('organization_id', TEST_ORG_ID)
    .in('key', ['owner', 'admin', 'sales_executive']);

  if (rolesError || !roles) {
    throw new Error(`Failed to load Test Realty roles: ${rolesError?.message ?? 'no data'}`);
  }

  const roleIdByKey = new Map<string, string>();
  for (const role of roles) {
    roleIdByKey.set(role.key, role.id);
  }

  for (const requiredKey of ['owner', 'admin', 'sales_executive'] as const) {
    if (!roleIdByKey.has(requiredKey)) {
      throw new Error(
        `Missing role "${requiredKey}" in organization ${TEST_ORG_ID}. Run \`npx supabase db reset\` first.`,
      );
    }
  }

  for (const spec of E2E_USERS) {
    const { data: existingUserId, error: lookupError } = await admin.rpc(
      'find_auth_user_id_by_email',
      { p_email: spec.email },
    );

    if (lookupError) {
      throw new Error(`Failed to look up ${spec.email}: ${lookupError.message}`);
    }

    let userId: string;
    if (existingUserId) {
      userId = String(existingUserId);
      const { error: updateError } = await admin.auth.admin.updateUserById(userId, {
        password: LOCAL_TEST_PASSWORD,
        email_confirm: true,
        user_metadata: { full_name: spec.fullName },
      });
      if (updateError) {
        throw new Error(`Failed to update ${spec.email}: ${updateError.message}`);
      }
    } else {
      const { data: created, error: createError } = await admin.auth.admin.createUser({
        email: spec.email,
        password: LOCAL_TEST_PASSWORD,
        email_confirm: true,
        user_metadata: { full_name: spec.fullName },
      });
      if (createError || !created.user) {
        throw new Error(`Failed to create ${spec.email}: ${createError?.message ?? 'no user'}`);
      }
      userId = created.user.id;
    }

    if (spec.platformRole) {
      const { error: platformError } = await admin.from('platform_users').upsert(
        {
          user_id: userId,
          platform_role: spec.platformRole,
        },
        { onConflict: 'user_id' },
      );
      if (platformError) {
        throw new Error(
          `Failed to upsert platform_users row for ${spec.email}: ${platformError.message}`,
        );
      }
      console.log(`Seeded ${spec.email} (platform_role=${spec.platformRole}, local-only)`);
    }

    if (spec.membership === null) {
      const { error: deleteError } = await admin
        .from('organization_memberships')
        .delete()
        .eq('user_id', userId);
      if (deleteError) {
        throw new Error(`Failed to clear memberships for ${spec.email}: ${deleteError.message}`);
      }
      if (!spec.platformRole) {
        console.log(`Seeded ${spec.email} (no membership)`);
      }
      continue;
    }

    const roleId = roleIdByKey.get(spec.membership.roleKey)!;
    const { data: existingMembership, error: memberLookupError } = await admin
      .from('organization_memberships')
      .select('id, role_id, portal_type, status')
      .eq('organization_id', TEST_ORG_ID)
      .eq('user_id', userId)
      .maybeSingle();

    if (memberLookupError) {
      throw new Error(
        `Failed to query membership for ${spec.email}: ${memberLookupError.message}`,
      );
    }

    if (!existingMembership) {
      const { error: insertError } = await admin.from('organization_memberships').insert({
        organization_id: TEST_ORG_ID,
        user_id: userId,
        role_id: roleId,
        portal_type: spec.membership.portalType,
        status: 'active',
      });
      if (insertError) {
        throw new Error(`Failed to insert membership for ${spec.email}: ${insertError.message}`);
      }
    } else if (
      existingMembership.role_id !== roleId ||
      existingMembership.portal_type !== spec.membership.portalType ||
      existingMembership.status !== 'active'
    ) {
      const { error: updateMemberError } = await admin
        .from('organization_memberships')
        .update({
          role_id: roleId,
          portal_type: spec.membership.portalType,
          status: 'active',
        })
        .eq('id', existingMembership.id);
      if (updateMemberError) {
        throw new Error(
          `Failed to update membership for ${spec.email}: ${updateMemberError.message}`,
        );
      }
    }

    console.log(
      `Seeded ${spec.email} (role=${spec.membership.roleKey}, portal=${spec.membership.portalType}, status=active)`,
    );
  }
}

await main();
