import { describe, expect, it } from "vitest";
import { canDelete, canEdit, canShare, canView, resolveAccess } from "@/lib/access";

const doc = {
  ownerId: "alice",
  shares: [
    { userId: "bob", role: "EDITOR" as const },
    { userId: "carol", role: "VIEWER" as const },
  ],
};

describe("resolveAccess", () => {
  it.each([
    ["alice", "owner"],
    ["bob", "editor"],
    ["carol", "viewer"],
    ["mallory", null],
  ])("%s -> %s", (user, expected) => {
    expect(resolveAccess(user, doc)).toBe(expected);
  });
});

describe("permission matrix", () => {
  const matrix = [
    // access,   view,  edit,  share, delete
    ["owner", true, true, true, true],
    ["editor", true, true, false, false],
    ["viewer", true, false, false, false],
    [null, false, false, false, false],
  ] as const;

  it.each(matrix)("%s", (access, view, edit, share, del) => {
    expect(canView(access)).toBe(view);
    expect(canEdit(access)).toBe(edit);
    expect(canShare(access)).toBe(share);
    expect(canDelete(access)).toBe(del);
  });
});
