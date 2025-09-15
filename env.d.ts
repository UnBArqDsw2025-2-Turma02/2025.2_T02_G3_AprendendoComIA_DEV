declare namespace NodeJS {
  interface ProcessEnv {
    MONGO_URL?: string;
    MONGODB_URI?: string;
    DB_NAME?: string;
    JWT_SECRET?: string;
    OPENAI_API_KEY?: string;
    OPENAI_MODEL?: string;
    CORS_ORIGINS?: string;
    AI_TUTOR_MOCK?: string;
  }
}


