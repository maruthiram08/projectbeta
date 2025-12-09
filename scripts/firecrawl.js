import Firecrawl from '@mendable/firecrawl-js';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

// Initialize Firecrawl with API key from environment
const firecrawl = new Firecrawl({
    apiKey: process.env.FIRECRAWL_API_KEY
});

export default firecrawl;

// Example usage functions

/**
 * Scrape a single URL and get markdown content
 */
export async function scrapeUrl(url) {
    const result = await firecrawl.scrapeUrl(url, {
        formats: ['markdown', 'html']
    });
    return result;
}

/**
 * Crawl an entire website
 */
export async function crawlWebsite(url, options = {}) {
    const result = await firecrawl.crawlUrl(url, {
        limit: options.limit || 50,
        scrapeOptions: {
            formats: ['markdown']
        },
        ...options
    });
    return result;
}

/**
 * Map a website to discover all URLs
 */
export async function mapWebsite(url) {
    const result = await firecrawl.mapUrl(url);
    return result;
}
