/** Resolves the branch a request is scoped to: branch-locked staff always get their token's
 * branch; the Owner (null branch) may narrow via `branchId`, else undefined = all branches. */
export function effectiveBranchId(
  authUser: { branchId: number | null },
  requestedBranchId?: unknown
): number | undefined {
  if (authUser.branchId != null) {
    return authUser.branchId;
  }

  const n = Number(requestedBranchId);
  return Number.isInteger(n) && n > 0 ? n : undefined;
}
