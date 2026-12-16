import { db as defaultDb, type PassantDB } from './schema';

/** Delete everything the app has stored. There's no way back. */
export async function clearData(db: PassantDB = defaultDb): Promise<void> {
  await db.transaction('rw', db.tables, () =>
    Promise.all(db.tables.map((table) => table.clear())),
  );
}
