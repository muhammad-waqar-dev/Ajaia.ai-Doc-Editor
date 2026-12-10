import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const USERS = [
  { email: "alice@ajaia.dev", name: "Alice Owner" },
  { email: "bob@ajaia.dev", name: "Bob Collaborator" },
  { email: "carol@ajaia.dev", name: "Carol Reviewer" },
];

async function main() {
  const passwordHash = await bcrypt.hash("password123", 10);
  const users = [];
  for (const u of USERS) {
    users.push(
      await prisma.user.upsert({
        where: { email: u.email },
        update: { name: u.name, passwordHash },
        create: { ...u, passwordHash },
      }),
    );
  }
  const [alice, bob, carol] = users;

  const existing = await prisma.document.count({ where: { ownerId: alice.id } });
  if (existing === 0) {
    const doc = await prisma.document.create({
      data: {
        title: "Welcome to Ajaia Docs",
        ownerId: alice.id,
        content: {
          type: "doc",
          content: [
            { type: "heading", attrs: { level: 1 }, content: [{ type: "text", text: "Welcome to Ajaia Docs" }] },
            {
              type: "paragraph",
              content: [
                { type: "text", text: "This document is owned by Alice and shared with " },
                { type: "text", marks: [{ type: "bold" }], text: "Bob (editor)" },
                { type: "text", text: " and " },
                { type: "text", marks: [{ type: "italic" }], text: "Carol (viewer)" },
                { type: "text", text: "." },
              ],
            },
            {
              type: "bulletList",
              content: ["Rich text formatting", "Autosave", "Sharing with roles"].map((t) => ({
                type: "listItem",
                content: [{ type: "paragraph", content: [{ type: "text", text: t }] }],
              })),
            },
          ],
        },
      },
    });
    await prisma.documentShare.createMany({
      data: [
        { documentId: doc.id, userId: bob.id, role: "EDITOR" },
        { documentId: doc.id, userId: carol.id, role: "VIEWER" },
      ],
    });
  }
  console.log("Seeded users:", USERS.map((u) => u.email).join(", "), "(password: password123)");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
