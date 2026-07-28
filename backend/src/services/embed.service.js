import {pipeline} from '@xenova/transformers';

// create embedding pipeline
const embedder = await pipeline('feature-extraction', 'Xenova/all-MiniLM-L6-v2');


// convert the text into embedding vector
export async function createEmbedding(text){
    //genrate embedding vector

    const output = await embedder(text,{
        pooling: 'mean', // average pooling
        normalize: true, // makes vector length standardized
    });

    // tensor to normal js array 
    return Array.from(output.data);
}