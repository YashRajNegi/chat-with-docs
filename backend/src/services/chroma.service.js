import { CloudClient } from "chromadb";
import crypto from "crypto";
import dotenv from "dotenv";

dotenv.config();

// Create Chroma Cloud client
const client = new CloudClient({
  apiKey: process.env.CHROMA_API_KEY,
  tenant: process.env.CHROMA_TENANT,
  database: process.env.CHROMA_DATABASE
});

// Get or create collection
export async function getCollection() {
  return await client.getOrCreateCollection({
    name: "rag-collection",
    embeddingFunction: { generate: () => [] } // We use our own embeddings, so this silences the warning
  });
}

// Store chunks, embeddings and metadata
export async function storeEmbeddings({
  chunks,
  embeddings,
  metadatas = [],
}) {
  const collection = await getCollection();

  // Generate globally unique IDs
  const ids = chunks.map(() => crypto.randomUUID());

  await collection.add({
    ids,
    documents: chunks,
    embeddings,
    metadatas,
  });

  return ids;
}

// Retrieve similar chunks
export async function retrieveEmbeddings(queryEmbedding, nResults = 3, fileName = null) {
  const collection = await getCollection();

  const queryParams = {
    queryEmbeddings: [queryEmbedding],
    nResults,
  };

  if (fileName) {
    queryParams.where = { "fileName": fileName };
  }

  const results = await collection.query(queryParams);

  return {
    documents: results.documents[0] || [],
    metadatas: results.metadatas[0] || [],
    ids: results.ids[0] || [],
    distances: results.distances[0] || [],
  };
}

// Retrieve unique indexed documents
export async function getIndexedDocuments() {
  const collection = await getCollection();
  
  try {
    const results = await collection.get({
      include: ["metadatas"]
    });
    
    if (!results || !results.metadatas) return [];
    
    // Extract unique filenames and calculate pages
    const docsMap = {};
    
    results.metadatas.forEach(meta => {
      if (meta && meta.fileName) {
        if (!docsMap[meta.fileName]) {
          docsMap[meta.fileName] = {
            fileName: meta.fileName,
            pages: new Set()
          };
        }
        if (meta.pageNumber) {
          docsMap[meta.fileName].pages.add(meta.pageNumber);
        }
      }
    });
    
    return Object.values(docsMap).map(doc => ({
      name: doc.fileName,
      totalPages: doc.pages.size
    }));
  } catch (err) {
    console.error("Error fetching indexed docs:", err);
    return [];
  }
}