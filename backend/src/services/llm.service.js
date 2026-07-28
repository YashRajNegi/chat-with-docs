import Groq from "groq-sdk";

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,
});

export async function generateAnswer(question, chunks) {

  const context = chunks.map((chunk, idx) => {
    const text = typeof chunk === "string" ? chunk : chunk.text;
    const meta = chunk.metadata || {};
    const sourceInfo = meta.fileName ? `Source: ${meta.fileName}, Page: ${meta.pageNumber || 1}` : `Chunk ${idx + 1}`;
    return `[${sourceInfo}]\n${text}`;
  }).join("\n\n");

  const response = await groq.chat.completions.create({

    model: "llama-3.1-8b-instant",

    messages: [
      {
        role: "system",
        content: `
You are an AI document assistant.

Your responsibilities:

1. If the user sends a greeting (hi, hello, hey, good morning, etc.), respond naturally and do not search the document.

2. If the user asks a question about the uploaded document, answer only using the provided context.

3. Do not mention "According to the document" or "Based on the source."

4. Do not include citations in the answer. The frontend will display them separately.

5. If the answer is not found in the provided context, respond:
"I couldn't find that information in the uploaded document."

6. Keep answers concise and natural.

IMPORTANT: If you used any chunks from the context to answer the question, at the very end of your response, you MUST include a hidden XML tag listing the chunk numbers (1-indexed) that you actually used.
For example, if you used Chunk 1 and Chunk 3, append: <citations>1, 3</citations>
If you did not use any chunks (e.g. you are just replying to a greeting, or the answer was not found), do not include the tag.
`
      },

      {
        role: "user",
        content: `
Context:

${context}

Question:

${question}
`
      }
    ]
  });

  return response.choices[0].message.content;
}

export async function streamAnswer(question, chunks, onToken) {
  const context = chunks.map((chunk, idx) => {
    const text = typeof chunk === "string" ? chunk : chunk.text;
    const meta = chunk.metadata || {};
    const sourceInfo = meta.fileName ? `Source: ${meta.fileName}, Page: ${meta.pageNumber || 1}` : `Chunk ${idx + 1}`;
    return `[${sourceInfo}]\n${text}`;
  }).join("\n\n");

  const stream = await groq.chat.completions.create({
    model: "llama-3.1-8b-instant",
    stream: true,
    messages: [
      {
        role: "system",
        content: `
You are an AI document assistant.

Your responsibilities:

1. If the user sends a greeting (hi, hello, hey, good morning, etc.), respond naturally and do not search the document.

2. If the user asks a question about the uploaded document, answer only using the provided context.

3. Do not mention "According to the document" or "Based on the source."

4. Do not include citations in the answer. The frontend will display them separately.

5. If the answer is not found in the provided context, respond:
"I couldn't find that information in the uploaded document."

6. Keep answers concise and natural.

IMPORTANT: If you used any chunks from the context to answer the question, at the very end of your response, you MUST include a hidden XML tag listing the chunk numbers (1-indexed) that you actually used.
For example, if you used Chunk 1 and Chunk 3, append: <citations>1, 3</citations>
If you did not use any chunks (e.g. you are just replying to a greeting, or the answer was not found), do not include the tag.
`
      },
      {
        role: "user",
        content: `
Context:

${context}

Question:

${question}
`
      }
    ]
  });

  for await (const chunk of stream) {
    const token = chunk.choices[0]?.delta?.content || "";
    if (token) {
      onToken(token);
    }
  }
}