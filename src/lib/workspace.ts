/** The customer's workspaces, read with their own sign-in so the app's access rules apply. */
import { AUTH_DEADLINE_MS, withDeadline } from "@/lib/deadline";
import { createServerSupabase } from "@/lib/supabase/server";
import type { Workspace } from "@/lib/tickets/rules";

type One<T> = T | T[] | null;
export type Membership = {
  organization_id: string;
  role: string;
  organizations: One<{ name: string; organization_subscriptions: One<{ subscription_plans: One<{ name: string }> }> }>;
};

const first = <T>(value: One<T> | undefined): T | undefined => (Array.isArray(value) ? value[0] : (value ?? undefined));

export function toWorkspaces(rows: Membership[]): (Workspace & { id: string })[] {
  return rows.flatMap((row) => {
    const organization = first(row.organizations);
    if (!organization) return [];
    const plan = first(first(organization.organization_subscriptions)?.subscription_plans)?.name ?? "Free";
    return [{ id: row.organization_id, name: organization.name, plan, role: row.role }];
  });
}

/** Empty when it cannot be read: a ticket is never blocked by this. */
export async function myWorkspaces(userId: string) {
  try {
    const supabase = await createServerSupabase();
    if (!supabase) return [];
    const query = supabase
      .from("organization_members")
      .select("organization_id, role, organizations(name, organization_subscriptions(subscription_plans(name)))")
      .eq("user_id", userId)
      .eq("status", "active");
    const { data, error } = await withDeadline(Promise.resolve(query), AUTH_DEADLINE_MS);
    if (error) throw error;
    return toWorkspaces(data as unknown as Membership[]);
  } catch (error) {
    console.error("Could not read the workspace", error);
    return [];
  }
}
