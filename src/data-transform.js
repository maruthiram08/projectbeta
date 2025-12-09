/**
 * Data Transformation Utility
 * Transforms scraped IPO data from Firecrawl format to the app's expected format
 */

// Standard lot sizes based on IPO type
const STANDARD_LOT_SIZES = {
    mainboard: 135,  // Typical for mainboard IPOs
    sme: 1000        // Typical for SME IPOs
};

/**
 * Determines if an IPO is SME based on its name
 * @param {string} name - IPO name
 * @returns {string} 'sme' or 'mainboard'
 */
function determineIPOType(name) {
    const nameLower = name.toLowerCase();
    return (nameLower.includes('sme') || nameLower.includes('bse sme') || nameLower.includes('nse sme'))
        ? 'sme'
        : 'mainboard';
}

/**
 * Parses a numeric string that may contain commas or special formatting
 * @param {string} value - Numeric string (e.g., "1,036.44" or "123.34")
 * @returns {number} Parsed number
 */
function parseNumericValue(value) {
    if (!value || value === '--' || value === '') return 0;
    // Remove commas and parse
    const cleaned = String(value).replace(/,/g, '');
    const parsed = parseFloat(cleaned);
    return isNaN(parsed) ? 0 : parsed;
}

/**
 * Parses GMP value which can be a number, "--", or text like "Listed @ ₹266.00 (90%)"
 * @param {string} gmpValue - GMP string
 * @returns {number|string} Parsed GMP number or original string if special format
 */
function parseGMP(gmpValue) {
    if (!gmpValue || gmpValue === '--') return '--';

    // Check if it contains "Listed @" - keep as is for display
    if (gmpValue.includes('Listed @')) return gmpValue;

    // Try to parse as number
    const parsed = parseNumericValue(gmpValue);
    return parsed > 0 ? parsed : '--';
}

/**
 * Determines IPO status based on close date
 * @param {string} closeDate - Date string in format "DD-MM-YYYY"
 * @returns {string} 'live' or 'closed'
 */
function determineStatus(closeDate) {
    if (!closeDate) return 'closed';

    try {
        // Parse date in DD-MM-YYYY format
        const [day, month, year] = closeDate.split('-');
        const close = new Date(year, month - 1, day);
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        return close >= today ? 'live' : 'closed';
    } catch (error) {
        console.error('Error parsing date:', closeDate, error);
        return 'closed';
    }
}

/**
 * Extracts the total subscription number from the formatted string
 * @param {string} totalSubscription - String like "**81.76** | **5th Dec 18:20**"
 * @returns {number} Total subscription value
 */
function parseTotalSubscription(totalSubscription) {
    if (!totalSubscription) return 0;

    // Extract number between ** markers
    const match = totalSubscription.match(/\*\*([0-9,.]+)\*\*/);
    if (match && match[1]) {
        return parseNumericValue(match[1]);
    }

    return 0;
}

/**
 * Transforms scraped IPO data to app format
 * @param {Array} scrapedData - Array of IPO objects from Firecrawl scraper
 * @returns {Array} Transformed IPO data
 */
export function transformIPOData(scrapedData) {
    if (!Array.isArray(scrapedData)) {
        console.error('Invalid data format: expected array');
        return [];
    }

    return scrapedData.map((ipo, index) => {
        const ipoType = determineIPOType(ipo.name);
        const lotSize = STANDARD_LOT_SIZES[ipoType];
        const price = parseNumericValue(ipo.price);
        const lotValue = price * lotSize;
        const status = determineStatus(ipo.closeDate);
        const totalSub = parseTotalSubscription(ipo.totalSubscription);

        return {
            id: index + 1,
            name: ipo.name,
            type: ipoType,
            status: status,
            price: price,
            lotSize: lotSize,
            lotValue: lotValue,
            size: ipo.ipoSize || 'N/A',
            closeDate: ipo.closeDate || 'N/A',
            gmp: parseGMP(ipo.gmp),
            subscription: {
                total: totalSub,
                qib: parseNumericValue(ipo.qib),
                nii: parseNumericValue(ipo.nii),
                rii: parseNumericValue(ipo.rii),
                shni: parseNumericValue(ipo.shni),
                bhni: parseNumericValue(ipo.bhni)
            }
        };
    });
}

/**
 * Loads and transforms IPO data from JSON file
 * @returns {Promise<Array>} Transformed IPO data
 */
export async function loadIPOData() {
    try {
        const response = await fetch('/ipo-data.json');

        if (!response.ok) {
            throw new Error(`Failed to load IPO data: ${response.status} ${response.statusText}`);
        }

        const scrapedData = await response.json();
        return transformIPOData(scrapedData);
    } catch (error) {
        console.error('Error loading IPO data:', error);
        throw error;
    }
}
