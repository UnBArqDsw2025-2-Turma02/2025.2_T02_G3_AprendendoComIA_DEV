import { MongoClient, Db } from 'mongodb';

let cachedClient: MongoClient | null = null;
let cachedDb: Db | null = null;

export async function connectToDatabase(): Promise<{ client: MongoClient; db: Db }> {
  if (cachedClient && cachedDb) {
    return { client: cachedClient, db: cachedDb };
  }

  const primaryUri = process.env.MONGO_URL || process.env.MONGODB_URI || '';
  const fallbacks = [
    'mongodb://mongo:27017/ailinguo',
    'mongodb://localhost:27017/ailinguo',
  ];
  const candidateUris = primaryUri ? [primaryUri, ...fallbacks.filter(u => u !== primaryUri)] : fallbacks;

  const dbNameEnv = process.env.DB_NAME;
  let lastError: unknown = null;
  for (const uri of candidateUris) {
    try {
      let dbName = dbNameEnv;
      if (!dbName) {
        try {
          const parsed = new URL(uri);
          const path = parsed.pathname?.replace(/^\//, '') || '';
          dbName = path || 'ailinguo';
        } catch {
          dbName = 'ailinguo';
        }
      }

      const client = new MongoClient(uri, { serverSelectionTimeoutMS: 2000 });
      await client.connect();
      const db = client.db(dbName);

      // Ensure indexes (idempotent)
      try {
        await Promise.all([
          db.collection('users').createIndex({ email: 1 }, { unique: true }),
          db.collection('chatSessions').createIndex({ userId: 1, createdAt: -1 }),
          db.collection('chatTurns').createIndex({ sessionId: 1, createdAt: 1 }),
          db.collection('srsReviews').createIndex({ userId: 1, cardId: 1 }, { unique: true }),
        ]);
      } catch (e) {
        console.error('Index creation error:', e);
      }

      cachedClient = client;
      cachedDb = db;
      return { client, db };
    } catch (err) {
      lastError = err;
    }
  }

  throw lastError || new Error('Unable to connect to MongoDB');
}


