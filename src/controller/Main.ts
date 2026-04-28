import { Request, Response } from 'express';
import { 
  DocumentService, 
  AgentService, 
  VectorStoreService, 
  SessionService 
} from '../services';
import { 
  UploadRequest, 
  ChatRequest, 
  SearchRequest, 
  ProcessingStatus 
} from '../types/api';
import { Logger } from '../utils/Logger';

/**
 * MainController handles the core business logic for LekhaAgent.
 * It orchestrates interactions between the document storage, 
 * vector search engine, and the Agentic workflow logic.
 */
export class MainController {
  private documentService: DocumentService;
  private agentService: AgentService;
  private vectorService: VectorStoreService;
  private sessionService: SessionService;

  constructor() {
    this.documentService = new DocumentService();
    this.agentService = new AgentService();
    this.vectorService = new VectorStoreService();
    this.sessionService = new SessionService();
  }

  /**
   * Handles document upload, metadata persistence, and triggers 
   * asynchronous background processing (chunking & embedding).
   */
  public uploadDocument = async (req: Request, res: Response): Promise<void> => {
    try {
      const { userId } = req.body as UploadRequest;
      const file = req.file;

      if (!file) {
        res.status(400).json({ error: 'No file provided' });
        return;
      }

      // 1. Persist file to Storage Service (S3/Supabase)
      // 2. Create database entry in 'documents' table
      const document = await this.documentService.initializeDocument(userId, {
        fileName: file.originalname,
        buffer: file.buffer,
        mimeType: file.mimetype
      });

      // 3. Trigger Agentic Engine background task (non-blocking)
      // This performs chunking and pgvector embedding generation
      this.documentService.processInBackground(document.id).catch((err) => {
        Logger.error(`Background processing failed for document ${document.id}:`, err);
      });

      res.status(202).json({
        success: true,
        documentId: document.id,
        status: ProcessingStatus.PENDING,
        message: 'Document received and queued for processing'
      });
    } catch (error) {
      Logger.error('Upload Error:', error);
      res.status(500).json({ error: 'Failed to process document upload' });
    }
  };

  /**
   * Stream-enabled chat endpoint. Implements RAG (Retrieval-Augmented Generation)
   * by fetching context from pgvector before invoking the Agentic Engine.
   */
  public chatWithAgent = async (req: Request, res: Response): Promise<void> => {
    const { userId, sessionId, message, stream = true } = req.body as ChatRequest;

    try {
      // 1. Retrieve session history for context window management
      const session = await this.sessionService.getOrCreateSession(userId, sessionId);

      // 2. Perform semantic search for relevant document chunks
      const context = await this.vectorService.searchRelevantContext(userId, message);

      if (stream) {
        this.handleStreamingResponse(res, session.id, message, context);
      } else {
        const response = await this.agentService.generateResponse(session.id, message, context);
        res.status(200).json(response);
      }
    } catch (error) {
      Logger.error('Chat Execution Error:', error);
      res.status(500).json({ error: 'Agent failed to generate a response' });
    }
  };

  /**
   * Internal helper for Server-Sent Events (SSE) streaming
   */
  private handleStreamingResponse = async (
    res: Response, 
    sessionId: string, 
    message: string, 
    context: any[]
  ): Promise<void> => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');

    try {
      await this.agentService.streamResponse(
        sessionId,
        message,
        context,
        (chunk) => {
          res.write(`data: ${JSON.stringify({ type: 'content', delta: chunk })}\n\n`);
        }
      );
      
      res.write(`data: ${JSON.stringify({ type: 'done' })}\n\n`);
      res.end();
    } catch (err) {
      res.write(`data: ${JSON.stringify({ type: 'error', message: 'Stream interrupted' })}\n\n`);
      res.end();
    }
  };

  /**
   * Retrieves all chat sessions for the authenticated user.
   */
  public getSessions = async (req: Request, res: Response): Promise<void> => {
    try {
      const { userId } = req.params; // Or extracted from auth middleware
      const sessions = await this.sessionService.listUserSessions(userId);
      res.status(200).json({ sessions });
    } catch (error) {
      Logger.error('Fetch Sessions Error:', error);
      res.status(500).json({ error: 'Could not retrieve chat history' });
    }
  };

  /**
   * Polling endpoint to check the status of long-running agentic tasks.
   */
  public getTaskStatus = async (req: Request, res: Response): Promise<void> => {
    try {
      const { taskId } = req.params;
      const status = await this.documentService.getProcessingStatus(taskId);
      
      if (!status) {
        res.status(404).json({ error: 'Task not found' });
        return;
      }

      res.status(200).json(status);
    } catch (error) {
      res.status(500).json({ error: 'Error fetching task status' });
    }
  };

  /**
   * Direct semantic search endpoint across the user's document knowledge base.
   */
  public semanticSearch = async (req: Request, res: Response): Promise<void> => {
    try {
      const { userId, query, limit = 5 } = req.body as SearchRequest;
      
      const results = await this.vectorService.similaritySearch({
        userId,
        query,
        limit,
        minScore: 0.7
      });

      res.status(200).json({ results });
    } catch (error) {
      Logger.error('Search Error:', error);
      res.status(500).json({ error: 'Semantic search failed' });
    }
  };
}

export default new MainController();