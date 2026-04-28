import { pgTable, uuid, text, varchar, timestamp, jsonb, customType } from 'drizzle-orm/pg-core';
import { drizzle } from 'drizzle-orm/postgres-js';
import { relations } from 'drizzle-orm';
import postgres from 'postgres';

/**
 * Custom pgvector type for Drizzle ORM
 * Supports OpenAI (1536) or other embedding dimensions
 */
const vector = customType<{ data: number[]; driverData: string }>({
  dataType() {
    return 'vector(1536)';
  },
  toDriver(value: number[]): string {
    return `[${value.join(',')}]`;
  },
  fromDriver(value: string): number[] {
    return value
      .replace(/[\[\]]/g, '')
      .split(',')
      .map((v) => parseFloat(v));
  },
});

// --- Schema Definitions ---

export const users = pgTable('users', {
  id: uuid('id').primaryKey().defaultRandom(),
  email: varchar('email', { length: 255 }).notNull().unique(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const documents = pgTable('documents', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  fileName: varchar('file_name', { length: 255 }).notNull(),
  fileUrl: text('file_url').notNull(),
  status: varchar('status', { length: 50 }).notNull().default('pending'), // pending, processed, failed
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const documentChunks = pgTable('document_chunks', {
  id: uuid('id').primaryKey().defaultRandom(),
  documentId: uuid('document_id')
    .notNull()
    .references(() => documents.id, { onDelete: 'cascade' }),
  content: text('content').notNull(),
  embedding: vector('embedding'),
});

export const chatSessions = pgTable('chat_sessions', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  title: varchar('title', { length: 255 }),
  metadata: jsonb('metadata').$type<{
    agentState?: any;
    toolOutputs?: Record<string, any>;
    lastActiveAt?: string;
  }>(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const messages = pgTable('messages', {
  id: uuid('id').primaryKey().defaultRandom(),
  sessionId: uuid('session_id')
    .notNull()
    .references(() => chatSessions.id, { onDelete: 'cascade' }),
  role: varchar('role', { length: 20 }).notNull(), // user, agent, system
  content: text('content').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// --- Relations ---

export const usersRelations = relations(users, ({ many }) => ({
  documents: many(documents),
  chatSessions: many(chatSessions),
}));

export const documentsRelations = relations(documents, ({ one, many }) => ({
  user: one(users, { fields: [documents.userId], references: [users.id] }),
  chunks: many(documentChunks),
}));

export const documentChunksRelations = relations(documentChunks, ({ one }) => ({
  document: one(documents, { fields: [documentChunks.documentId], references: [documents.id] }),
}));

export const chatSessionsRelations = relations(chatSessions, ({ one, many }) => ({
  user: one(users, { fields: [chatSessions.userId], references: [users.id] }),
  messages: many(messages),
}));

export const messagesRelations = relations(messages, ({ one }) => ({
  session: one(chatSessions, { fields: [messages.sessionId], references: [chatSessions.id] }),
}));

// --- Database Connection ---

const connectionString = process.env.DATABASE_URL!;

// Prevent multiple connections in development (Next.js HMR)
const globalForDb = global as unknown as {
  conn: postgres.Sql | undefined;
};

const conn = globalForDb.conn ?? postgres(connectionString);
if (process.env.NODE_ENV !== 'production') globalForDb.conn = conn;

export const db = drizzle(conn, {
  schema: {
    users,
    documents,
    documentChunks,
    chatSessions,
    messages,
    usersRelations,
    documentsRelations,
    documentChunksRelations,
    chatSessionsRelations,
    messagesRelations,
  },
});

/**
 * Database Initialization Logic
 * Note: In production, run migrations using 'drizzle-kit push' or 'drizzle-kit migrate'.
 */
export const initDb = async () => {
  try {
    // Basic verification of connection
    await conn`SELECT 1`;
    console.log('Database connection established successfully.');
    
    // Ensure pgvector extension exists
    await conn`CREATE EXTENSION IF NOT EXISTS vector`;
    
  } catch (error) {
    console.error('Failed to initialize database:', error);
    throw error;
  }
};