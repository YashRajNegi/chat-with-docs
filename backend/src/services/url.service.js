import axios from "axios"
import * as cheerio from 'cheerio';

export async function extractTextFromURL(url) {
    try {
        const response = await axios.get(url, {
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
            }
        })

        const html = response.data;

        const $ = cheerio.load(html);

        $('script, style, noscript, iframe, img, svg, nav, footer').remove();

        const text = $('body').text().replace(/\s+/g, ' ').trim();

        const title = $('title').text() || url;

        return { text, title, sourceUrl: url };

    }catch (error) {
    throw new Error(`Failed to scrape URL ${url}: ${error.message}`);
  }
}