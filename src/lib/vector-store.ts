import { createHash } from 'node:crypto';
import { neon } from '@neondatabase/serverless';
import { knowledgeById, knowledgeDocs, type KnowledgeDoc } from '@/lib/knowledge';

export type QueryRunner = (text: string, params?: unknown[]) => Promise<Record<string, unknown>[]>;
export type Embedder = (texts: string[]) => Promise<number[][]>;
export type KnowledgeHit = { doc: KnowledgeDoc; similarity: number };

export const embeddingDimensions = 1536;
const table = 'wefam_knowledge';
const vector = (values: number[]) => `[${values.join(',')}]`;
const hashOf = (doc: KnowledgeDoc, model: string) => createHash('sha256').update(`${model}\n${doc.text}`).digest('hex');

let neonRunner: QueryRunner | undefined;
let indexed: { key: string; ready: Promise<void> } | undefined;

export function vectorStoreConfigured() {
  return Boolean(process.env.DATABASE_URL?.trim());
}

function defaultRunner(): QueryRunner {
  if (!neonRunner) {
    const sql = neon(process.env.DATABASE_URL!.trim());
    neonRunner = async (text, params = []) => await sql.query(text, params) as Record<string, unknown>[];
  }
  return neonRunner;
}

/**
 * Keeps the pgvector table in step with the reviewed data in the repository.
 * Items whose text or embedding model changed are embedded again, removed items are deleted.
 * The app's own data is the source of truth, so the table can always be rebuilt from it.
 */
async function syncKnowledge(run: QueryRunner, embed: Embedder, model: string) {
  await run('CREATE EXTENSION IF NOT EXISTS vector');
  await run(`CREATE TABLE IF NOT EXISTS ${table} (
    id TEXT PRIMARY KEY, kind TEXT NOT NULL, title TEXT NOT NULL, body TEXT NOT NULL,
    embedding VECTOR(${embeddingDimensions}) NOT NULL, embedding_hash TEXT NOT NULL, updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )`);

  const stored = new Map((await run(`SELECT id, embedding_hash FROM ${table}`)).map((row) => [String(row.id), String(row.embedding_hash)]));
  const stale = knowledgeDocs.filter((doc) => stored.get(doc.id) !== hashOf(doc, model));
  const removed = [...stored.keys()].filter((id) => !knowledgeById.has(id));
  if (removed.length) await run(`DELETE FROM ${table} WHERE id = ANY($1::text[])`, [removed]);
  if (!stale.length) return;

  const embeddings = await embed(stale.map((doc) => doc.text));
  if (embeddings.length !== stale.length || embeddings.some((item) => item.length !== embeddingDimensions)) throw new Error('embedding shape');
  for (const [index, doc] of stale.entries()) {
    await run(
      `INSERT INTO ${table} (id, kind, title, body, embedding, embedding_hash) VALUES ($1, $2, $3, $4, $5::vector, $6)
       ON CONFLICT (id) DO UPDATE SET kind = EXCLUDED.kind, title = EXCLUDED.title, body = EXCLUDED.body,
         embedding = EXCLUDED.embedding, embedding_hash = EXCLUDED.embedding_hash, updated_at = now()`,
      [doc.id, doc.kind, doc.title, doc.text, vector(embeddings[index]), hashOf(doc, model)],
    );
  }
}

/** Finds the reviewed items closest in meaning to the query, by cosine similarity in pgvector. */
export async function searchKnowledge(query: string, options: { embed: Embedder; model: string; limit?: number; run?: QueryRunner }): Promise<KnowledgeHit[]> {
  const run = options.run ?? defaultRunner();
  const key = `${options.model}:${knowledgeDocs.length}`;
  if (indexed?.key !== key) {
    const ready = syncKnowledge(run, options.embed, options.model);
    indexed = { key, ready };
    ready.catch(() => { if (indexed?.ready === ready) indexed = undefined; });
  }
  await indexed.ready;

  const [queryEmbedding] = await options.embed([query]);
  if (queryEmbedding?.length !== embeddingDimensions) throw new Error('embedding shape');
  const rows = await run(
    `SELECT id, 1 - (embedding <=> $1::vector) AS similarity FROM ${table} ORDER BY embedding <=> $1::vector LIMIT $2`,
    [vector(queryEmbedding), options.limit ?? 8],
  );
  return rows.flatMap((row) => {
    const doc = knowledgeById.get(String(row.id));
    return doc ? [{ doc, similarity: Number(row.similarity) }] : [];
  });
}
