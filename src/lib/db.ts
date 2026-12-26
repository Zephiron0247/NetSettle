import { neon } from "@neondatabase/serverless";

// Database connection. Used only on the server.
export const sql = neon(process.env.DATABASE_URL!);