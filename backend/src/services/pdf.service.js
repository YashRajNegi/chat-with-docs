import fs from "fs";
import { PDFParse } from "pdf-parse";

// extract karege text ko pdf file se
export async function extractTextFromPDF(pdfPath) {
    try {
        // pdf file ko read karege
        const dataBuffer = fs.readFileSync(pdfPath);

        // parse pdf
        const parser = new PDFParse({ data: dataBuffer });
        const data = await parser.getText();
        await parser.destroy();

        return data.text;
    } catch (error) {
        console.error("Error extracting text from PDF:", error);

        throw new Error("Error extracting text from PDF");
    }
}

// extract text page by page with page numbers for citations
export async function extractPagesFromPDF(pdfPath) {
    try {
        const dataBuffer = fs.readFileSync(pdfPath);
        const parser = new PDFParse({ data: dataBuffer });
        const result = await parser.getText();
        await parser.destroy();

        return (result.pages || []).map(page => ({
            pageNumber: page.num || 1,
            text: page.text || ""
        }));
    } catch (error) {
        console.error("Error extracting pages from PDF:", error);
        throw new Error("Error extracting pages from PDF");
    }
}
