/**
 * Role-based access control for MobiPOS.
 *
 * Roles:
 *   admin   — full access to all operations
 *   cashier — can create sales and customers; cannot modify inventory,
 *             suppliers, purchases, or expenses
 *
 * Enforcement lives in the data layer (repositories), not just the UI.
 */

import { Role } from "@/types";

export interface Actor {
  userId: string;
  role: Role;
}

/** Thrown when an actor attempts an operation their role does not permit. */
export class PermissionError extends Error {
  public readonly role: Role;
  public readonly action: string;

  constructor(action: string, role: Role) {
    super(`Permission denied: "${action}" requires admin role (current: ${role})`);
    this.name = "PermissionError";
    this.role = role;
    this.action = action;
  }
}

/** Require the actor to be an admin. Throws PermissionError otherwise. */
export function requireAdmin(actor: Actor, action: string): void {
  if (actor.role !== "admin") {
    throw new PermissionError(action, actor.role);
  }
}

/** Require the actor to have one of the allowed roles. */
export function requireRole(
  actor: Actor,
  allowed: Role[],
  action: string
): void {
  if (!allowed.includes(actor.role)) {
    throw new PermissionError(action, actor.role);
  }
}

/** Operations cashiers are permitted to perform (everything else is admin-only). */
export const CASHIER_ALLOWED: Role[] = ["admin", "cashier"];
