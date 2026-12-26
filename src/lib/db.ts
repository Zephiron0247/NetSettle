import { neon } from "@neondatabase/serverless";

const query = neon(process.env.DATABASE_URL!); // the real database connection
const wait = (ms: number) => new Promise((done) => setTimeout(done, ms)); // pause

// Network errors where the request never reached the database, so retrying is safe.
const SAFE = ["ENOTFOUND", "EAI_AGAIN", "ECONNREFUSED", "ETIMEDOUT", "UND_ERR_CONNECT_TIMEOUT"];

// Used exactly like before: sql`select ...`
export async function sql(strings: TemplateStringsArray, ...values: unknown[]) {
  for (let attempt = 1; ; attempt++) {
    try {
      return await query(strings, ...values); // worked: return the rows
    } catch (e: any) {
      const code = e?.sourceError?.cause?.code; // network error name
      const waking = /compute.*(isn't|not).*available/i.test(e?.message ?? ""); // Neon still waking
      if (attempt === 5 || !(SAFE.includes(code) || waking)) throw e; // give up
      console.log(`Database not reachable, retry ${attempt}`);
      await wait(attempt * 1000); // wait 1s, 2s, 3s, 4s
    }
  }
}