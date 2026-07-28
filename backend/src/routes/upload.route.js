import express from "express";
import upload from "../utils/upload.js";
import { extractPagesFromPDF } from "../services/pdf.service.js";
import { createEmbedding } from "../services/embed.service.js";
import { chunkPages } from "../services/chunk.service.js";
import { storeEmbeddings, getIndexedDocuments } from "../services/chroma.service.js";

const router = express.Router();

router.get("/", async (req, res) => {
  try {
    const docs = await getIndexedDocuments();
    res.json(docs);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post("/", upload.single("file"), async(req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: "No PDF file provided" });
    }

    const filePath = req.file.path;
    const fileName = req.file.originalname;

    // extract pages from pdf file
    const pages = await extractPagesFromPDF(filePath);

    // chunk the pages with metadata
    const chunkObjects = chunkPages(pages, fileName);

    if (chunkObjects.length === 0) {
      return res.status(400).json({ error: "Could not extract text from PDF or document is empty." });
    }

    // extract text array and metadata array
    const chunks = chunkObjects.map(c => c.text);
    const metadatas = chunkObjects.map(c => c.metadata);

    // create embeddings for each chunk
    const embeddings = await Promise.all(chunks.map((chunk) => createEmbedding(chunk)));

    // store in ChromaDB with metadata
    await storeEmbeddings({ chunks, embeddings, metadatas });

    res.json({
      message: "File uploaded and indexed successfully into ChromaDB!",
      fileName: fileName,
      totalPages: pages.length,
      tokenChunks: chunks.length,
      embeddingDimensions: embeddings[0].length,
      firstChunk: chunkObjects[0],
    });
  } catch (error) {
    console.error("Upload error:", error);
    res.status(500).json({ error: error.message });
  }
});

export default router;
