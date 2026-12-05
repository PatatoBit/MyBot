import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { createClient } from "@supabase/supabase-js";

const KNOWLEDGE_ID = "160a2631-5bf7-46f3-bf3f-ae406d48befa";
const KNOWLEDGE_TITLE = "About Pat";

function loadEnvFiles() {
  for (const name of [".env.local", ".env"]) {
    const filePath = resolve(process.cwd(), name);
    if (!existsSync(filePath)) continue;
    const text = readFileSync(filePath, "utf8");
    for (const rawLine of text.split("\n")) {
      const line = rawLine.trim();
      if (!line || line.startsWith("#")) continue;
      const eq = line.indexOf("=");
      if (eq === -1) continue;
      const key = line.slice(0, eq).trim();
      let value = line.slice(eq + 1).trim();
      if (
        (value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'"))
      ) {
        value = value.slice(1, -1);
      }
      if (process.env[key] === undefined) {
        process.env[key] = value;
      }
    }
  }
}

function required(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(`Missing ${name}. Copy .env.example to .env.local and fill it in.`);
  }
  return value;
}

async function main() {
  loadEnvFiles();

  const url = required("SUPABASE_URL");
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!serviceRoleKey) {
    throw new Error(
      "npm run seed writes the knowledge table directly, so it needs SUPABASE_SERVICE_ROLE_KEY. With only SUPABASE_ANON_KEY, apply the seed SQL in the Supabase SQL editor or via MCP instead.",
    );
  }
  const ownerId = required("OWNER_ID");

  const knowledgePath = resolve(process.cwd(), "seed/about-pat.md");
  if (!existsSync(knowledgePath)) {
    throw new Error("Missing seed/about-pat.md");
  }
  const body = readFileSync(knowledgePath, "utf8").trim();
  if (!body) {
    throw new Error("seed/about-pat.md is empty");
  }

  const supabase = createClient(url, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const { error } = await supabase.from("knowledge").upsert(
    {
      id: KNOWLEDGE_ID,
      owner_id: ownerId,
      title: KNOWLEDGE_TITLE,
      body,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "id" },
  );

  if (error) {
    throw new Error(`Failed to upsert knowledge: ${error.message}`);
  }

  console.log(`Seeded "${KNOWLEDGE_TITLE}" for OWNER_ID ${ownerId} (${body.length} characters).`);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : "Seed failed.");
  process.exit(1);
});
