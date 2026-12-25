import { MongoClient, ServerApiVersion, type Db } from "mongodb";

const GLOBAL_KEY = "__ecoBuyClientMongo";

interface MongoCache {
  client: MongoClient | null;
  db: Db | null;
  promise: Promise<{ client: MongoClient; db: Db }> | null;
}

const getCache = (): MongoCache => {
  const g = globalThis as unknown as Record<string, MongoCache | undefined>;
  if (!g[GLOBAL_KEY]) {
    g[GLOBAL_KEY] = { client: null, db: null, promise: null };
  }
  return g[GLOBAL_KEY];
};

export async function getServerMongoDb(): Promise<{ client: MongoClient; db: Db }> {
  const uri = process.env.MONGODB_URI?.trim();
  const dbName = process.env.MONGODB_DB_NAME?.trim() || "eco_buy";

  if (!uri) {
    console.error("[ECO-Buy Auth DB] MONGODB_URI is not configured in eco-buy-client environment.");
    throw new Error("MONGODB_URI is not configured for eco-buy-client.");
  }

  const cache = getCache();
  if (cache.client && cache.db) {
    return { client: cache.client, db: cache.db };
  }

  if (!cache.promise) {
    const client = new MongoClient(uri, {
      serverApi: {
        version: ServerApiVersion.v1,
        strict: true,
        deprecationErrors: true,
      },
      maxPoolSize: 10,
      minPoolSize: 0,
      maxIdleTimeMS: 60000,
      serverSelectionTimeoutMS: 10000,
      connectTimeoutMS: 10000,
    });

    cache.promise = client
      .connect()
      .then((connected) => {
        const db = connected.db(dbName);
        cache.client = connected;
        cache.db = db;
        return { client: connected, db };
      })
      .catch((err) => {
        console.error("[ECO-Buy Auth DB] MongoDB connection failed:", err.message);
        cache.promise = null;
        throw err;
      });
  }

  return cache.promise;
}
