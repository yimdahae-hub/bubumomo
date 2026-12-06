import { createHash } from 'node:crypto';
import { neon } from '@neondatabase/serverless';
import { keywordMatches, knowledgeById, knowledgeDocs, type KnowledgeDoc } from '@/lib/knowledge';

export type QueryRunner = (text: string, params?: unknown[]) => Promise<Record<string, unknown>[]>;
export type Embedder = (texts: string[]) => Promise<number[][]>;
export type KnowledgeHit = { doc: KnowledgeDoc; similarity: number };

export const embeddingDimensions = 1536;
const table = 'wefam_knowledge';
const batchSize = 64;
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

  // The manual adds a few hundred passages, so embed and store in batches rather than one request per row.
  for (let start = 0; start < stale.length; start += batchSize) {
    const batch = stale.slice(start, start + batchSize);
    const embeddings = await embed(batch.map((doc) => doc.text));
    if (embeddings.length !== batch.length || embeddings.some((item) => item.length !== embeddingDimensions)) throw new Error('embedding shape');
    await run(
      `INSERT INTO ${table} (id, kind, title, body, embedding, embedding_hash)
       SELECT item.id, item.kind, item.title, item.body, item.embedding::vector, item.hash
       FROM unnest($1::text[], $2::text[], $3::text[], $4::text[], $5::text[], $6::text[]) AS item(id, kind, title, body, embedding, hash)
       ON CONFLICT (id) DO UPDATE SET kind = EXCLUDED.kind, title = EXCLUDED.title, body = EXCLUDED.body,
         embedding = EXCLUDED.embedding, embedding_hash = EXCLUDED.embedding_hash, updated_at = now()`,
      [batch.map((doc) => doc.id), batch.map((doc) => doc.kind), batch.map((doc) => doc.title), batch.map((doc) => doc.text),
        embeddings.map(vector), batch.map((doc) => hashOf(doc, model))],
    );
  }
}

/** Finds the reviewed items closest in meaning to the query, by cosine similarity in pgvector. */
export async function searchKnowledge(query: string, options: { embed: Embedder; model: string; limit?: number; run?: QueryRunner; keywords?: string }): Promise<KnowledgeHit[]> {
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
  // Two lanes, so the long manual cannot crowd the short reviewed cards out of the results.
  const limit = options.limit ?? 8;
  const lane = (operator: '=' | '<>', count: number) => run(
    `SELECT id, 1 - (embedding <=> $1::vector) AS similarity FROM ${table} WHERE kind ${operator} 'manual' ORDER BY embedding <=> $1::vector LIMIT $2`,
    [vector(queryEmbedding), count],
  );
  // Hybrid search: items that match the question's own words are added to what the vectors found.
  const exact = keywordMatches(options.keywords ?? query).map((doc) => doc.id);
  const [reviewed, manual, matched] = await Promise.all([
    lane('<>', Math.ceil(limit * 0.6)), lane('=', Math.floor(limit * 0.5)),
    exact.length ? run(`SELECT id, 1 - (embedding <=> $1::vector) AS similarity FROM ${table} WHERE id = ANY($2::text[])`, [vector(queryEmbedding), exact]) : [],
  ]);
  const seen = new Set<string>();
  const rows = [...matched, ...reviewed, ...manual].filter((row) => !seen.has(String(row.id)) && seen.add(String(row.id))).sort((left, right) => Number(right.similarity) - Number(left.similarity));
  return rows.flatMap((row) => {
    const doc = knowledgeById.get(String(row.id));
    return doc ? [{ doc, similarity: Number(row.similarity) }] : [];
  });
}
