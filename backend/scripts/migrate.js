/**
 * Applies schema changes and seeds to the configured database, then exits.
 * The server also migrates on boot; this lets deploys migrate (and fail) before restarting.
 *   npm run migrate
 */
import { getDb } from '../src/db/index.js';

const db = await getDb();
console.log(`Database is up to date (${db.engine}).`);
await db.close();
