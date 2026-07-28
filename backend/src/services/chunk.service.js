export function chunkText(
    text,
    chunkSize = 1000, 
    chunkOverlap = 200
){
    const chunks = [];
    const words = text.split(/\s+/);
    
    let i = 0;
    while (i < words.length) {
        const chunk = words.slice(i, i + (chunkSize / 5)).join(" ");
        chunks.push(chunk);
        i += (chunkSize / 5) - (chunkOverlap / 5);
        if (i < 0) i = words.length; // infinite loop protection
    }
    return chunks;
}

export function chunkPages(
    pages,
    fileName,
    chunkSize = 1000,
    chunkOverlap = 200
) {
    const chunkObjects = [];
    let globalChunkIndex = 0;

    for (const page of pages) {
        const text = page.text || "";
        if (!text.trim()) continue;

        // Split by words instead of arbitrary characters to avoid cutting words in half
        const words = text.split(/\s+/);
        const wordsPerChunk = Math.floor(chunkSize / 5); // Rough approximation of words (5 chars per word)
        const overlapWords = Math.floor(chunkOverlap / 5);

        let i = 0;
        while (i < words.length) {
            const chunkSlice = words.slice(i, i + wordsPerChunk).join(" ");
            if (chunkSlice.trim()) {
                chunkObjects.push({
                    text: chunkSlice,
                    metadata: {
                        fileName: fileName,
                        pageNumber: page.pageNumber,
                        chunkIndex: globalChunkIndex++
                    }
                });
            }
            i += (wordsPerChunk - overlapWords);
            if (wordsPerChunk - overlapWords <= 0) break; // prevent infinite loop
        }
    }

    return chunkObjects;
}