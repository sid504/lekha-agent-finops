import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import compression from 'compression';
import dotenv from 'dotenv';

dotenv.config();

/**
 * LekhaAgent Server
 * Main entry point for the Express/Node.js API Gateway.
 */

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(helmet());
app.use(cors());
app.use(compression());
app.use(express.json({ limit: '50mb' }));
app.use(morgan('combined'));

// Types
interface CustomError extends Error {
  status?: number;
}

/**
 * @route   GET /health
 * @desc    Health check endpoint
 */
app.get('/health', (req: Request, res: Response) => {
  res.status(200).json({ status: 'OK', timestamp: new Date().toISOString() });
});

/**
 * @route   POST /api/v1/auth
 * @desc    User registration and authentication logic
 */
app.post('/api/v1/auth', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { email, password } = req.body;
    // Integration logic with Supabase Auth or internal Auth service
    res.status(200).json({ success: true, message: "Authentication successful", token: "jwt_token_here" });
  } catch (error) {
    next(error);
  }
});

/**
 * @route   POST /api/v1/documents/upload
 * @desc    Upload document and trigger background vectorization
 */
app.post('/api/v1/documents/upload', async (req: Request, res: Response, next: NextFunction) => {
  try {
    // In production, use multer for file handling and push to S3/Supabase Storage
    // Trigger LangGraph workflow for processing
    res.status(202).json({ 
      document_id: "uuid-doc-id", 
      status: "processing", 
      message: "Document upload initiated and queued for vectorization" 
    });
  } catch (error) {
    next(error);
  }
});

/**
 * @route   POST /api/v1/agent/chat
 * @desc    Stream-enabled endpoint for real-time agent interaction (RAG retrieval)
 */
app.post('/api/v1/agent/chat', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { session_id, message } = req.body;
    
    // Set headers for streaming response
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');

    // Proxy request to the Python Agentic Engine (FastAPI/LangGraph)
    // For now, returning a mock stream frame
    res.write(`data: ${JSON.stringify({ chunk: "Analyzing document context..." })}\n\n`);
    
    // Simulate end of stream
    setTimeout(() => {
      res.write(`data: [DONE]\n\n`);
      res.end();
    }, 1000);
  } catch (error) {
    next(error);
  }
});

/**
 * @route   GET /api/v1/agent/sessions
 * @desc    Retrieve list of previous agent conversations
 */
app.get('/api/v1/agent/sessions', async (req: Request, res: Response, next: NextFunction) => {
  try {
    // Logic to fetch from chat_sessions table via SQLAlchemy/Prisma/Direct DB call
    res.status(200).json({
      sessions: [
        { id: "1", title: "Financial Summary Q4", created_at: new Date() },
        { id: "2", title: "Legal Review - Vendor Contract", created_at: new Date() }
      ]
    });
  } catch (error) {
    next(error);
  }
});

/**
 * @route   GET /api/v1/agent/task-status/:task_id
 * @desc    Check status of long-running agentic tasks
 */
app.get('/api/v1/agent/task-status/:task_id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { task_id } = req.params;
    // Check background task state (Redis/Celery/Temporal status)
    res.status(200).json({ task_id, status: "completed", progress: 100 });
  } catch (error) {
    next(error);
  }
});

/**
 * @route   POST /api/v1/search
 * @desc    Semantic search across documents using pgvector
 */
app.post('/api/v1/search', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { query, limit = 5 } = req.body;
    // Embedding generation via Sentence-Transformers -> pgvector similarity search
    res.status(200).json({
      results: [
        { document_id: "uuid", excerpt: "Matched content from vector store...", score: 0.89 }
      ]
    });
  } catch (error) {
    next(error);
  }
});

/**
 * Error Handling Middleware
 */
app.use((err: CustomError, req: Request, res: Response, next: NextFunction) => {
  const status = err.status || 500;
  const message = err.message || 'Internal Server Error';
  
  console.error(`[Error] ${status} - ${message}`);
  
  res.status(status).json({
    error: {
      message,
      status,
      timestamp: new Date().toISOString(),
      path: req.originalUrl
    }
  });
});

/**
 * Initialization
 */
app.listen(PORT, () => {
  console.log(`LekhaAgent Gateway running on port ${PORT}`);
  console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
});

export default app;