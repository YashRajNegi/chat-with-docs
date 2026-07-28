import express from "express";
import { retrieveRelevantChunks } from "../services/retrieval.service.js";
import { generateAnswer, streamAnswer } from "../services/llm.service.js";

const router = express.Router();

router.post("/", async (req, res) => {
  try {
    const { query, stream = false, fileName = null } = req.body;

    if (!query) {
      return res.status(400).json({ error: "Query is required" });
    }

    // retrieve chunks with metadata (filtered by fileName if provided)
    const chunks = await retrieveRelevantChunks(query, fileName);

    if (stream) {
      // setup SSE headers
      res.setHeader("Content-Type", "text/event-stream");
      res.setHeader("Cache-Control", "no-cache");
      res.setHeader("Connection", "keep-alive");
      res.flushHeaders();

      // emit retrieved sources first
      const sourcesPayload = JSON.stringify({
        type: "sources",
        sources: chunks.map(c => ({
          fileName: c.metadata?.fileName || "Unknown Document",
          pageNumber: c.metadata?.pageNumber || 1,
          snippet: c.text ? c.text.slice(0, 150) + "..." : ""
        }))
      });
      res.write(`data: ${sourcesPayload}\n\n`);

      // stream LLM answer tokens
      await streamAnswer(query, chunks, (token) => {
        const tokenPayload = JSON.stringify({ type: "token", content: token });
        res.write(`data: ${tokenPayload}\n\n`);
      });

      // emit done event
      res.write(`data: ${JSON.stringify({ type: "done" })}\n\n`);
      return res.end();
    } else {
      // standard JSON completion
      const answer = await generateAnswer(query, chunks);
      return res.json({ query, answer, chunks });
    }
  } catch (error) {
    console.error("Chat error:", error);
    if (!res.headersSent) {
      res.status(500).json({ error: error.message });
    } else {
      res.write(`data: ${JSON.stringify({ type: "error", error: error.message })}\n\n`);
      res.end();
    }
  }
});

export default router;
