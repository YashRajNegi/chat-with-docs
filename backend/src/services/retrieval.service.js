import { getCollection, retrieveEmbeddings } from "./chroma.service.js";
import { createEmbedding } from "./embed.service.js";

// Retrieve relevant chunks
export async function retrieveRelevantChunks(query, fileName = null) {

  // convert query -> embedding
  const queryEmbedding = await createEmbedding(query);

  // search similar vectors
  const results = await retrieveEmbeddings(queryEmbedding, 3, fileName);

  const docs = results.documents ?? [];
  const metas = results.metadatas ?? [];

  // return top matched chunks with their metadata
  return docs.map((doc, index) => ({
    text: doc,
    metadata: metas[index] || {}
  }));
}