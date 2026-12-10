/**
 * Prisma Client Extension for PostgreSQL Row-Level Security (Blueprint Phase 1).
 * Sets `app.current_organization_id` and `app.is_super_admin` inside every DB transaction
 * using `set_config(..., true)` (transaction-local) so pooled connections never leak tenant context.
 */
export interface TenantDbContext {
  organizationId: string | null;
  isSuperAdmin: boolean;
}

export function createTenantScopedExecutor<TPrisma extends { $transaction: Function; $executeRaw: Function }>(
  prisma: TPrisma,
  ctx: TenantDbContext
) {
  return async function withTenantRls<TResult>(fn: (tx: TPrisma) => Promise<TResult>): Promise<TResult> {
    return prisma.$transaction(async (tx: TPrisma) => {
      await tx.$executeRaw`SELECT set_config('app.current_organization_id', ${ctx.organizationId ?? ""}, true)`;
      await tx.$executeRaw`SELECT set_config('app.is_super_admin', ${ctx.isSuperAdmin ? "true" : "false"}, true)`;
      return fn(tx);
    });
  };
}
