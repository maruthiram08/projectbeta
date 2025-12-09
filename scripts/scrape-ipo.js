import Firecrawl from '@mendable/firecrawl-js';
import dotenv from 'dotenv';
import fs from 'fs';

dotenv.config();

const firecrawl = new Firecrawl({
    apiKey: process.env.FIRECRAWL_API_KEY
});

async function scrapeIPOData() {
    console.log('🔥 Scraping IPO subscription data...\n');

    try {
        const result = await firecrawl.scrape('https://www.investorgain.com/report/ipo-subscription-live/333/all/', {
            formats: ['markdown']
        });

        // Parse the markdown table
        const lines = result.markdown.split('\n');
        const ipoData = [];

        for (const line of lines) {
            // Match table rows with IPO data
            if (line.startsWith('|') && line.includes('IPO') || line.includes('SME')) {
                const cells = line.split('|').map(cell => cell.trim()).filter(cell => cell);

                if (cells.length >= 10 && !cells[0].includes('Name')) {
                    // Extract IPO name from the first cell (remove markdown links and GMP info)
                    const nameMatch = cells[0].match(/\[([^\]]+)\]/);
                    const gmpMatch = cells[0].match(/GMP:₹([^\s\)]+)/);
                    const listingMatch = cells[0].match(/L@([^\s]+)\s*\(([^)]+)\)/);

                    const ipoEntry = {
                        name: nameMatch ? nameMatch[1] : cells[0],
                        gmp: gmpMatch ? gmpMatch[1] : (listingMatch ? `Listed @ ₹${listingMatch[1]} (${listingMatch[2]})` : 'N/A'),
                        totalSubscription: cells[1]?.replace(/<br>/g, ' | ') || 'N/A',
                        qib: cells[2] || 'N/A',
                        shni: cells[3] || 'N/A',
                        bhni: cells[4] || 'N/A',
                        nii: cells[5] || 'N/A',
                        rii: cells[6] || 'N/A',
                        anchor: cells[7] || 'N/A',
                        ipoSize: cells[8] || 'N/A',
                        price: cells[9] || 'N/A',
                        pe: cells[10] || 'N/A',
                        closeDate: cells[11] || 'N/A'
                    };

                    ipoData.push(ipoEntry);
                }
            }
        }

        // Remove duplicates (header rows that might be captured)
        const uniqueIPOs = ipoData.filter(ipo =>
            !ipo.name.includes('Total') &&
            !ipo.name.includes('QIB') &&
            ipo.name.length > 3
        );

        console.log('✅ Successfully extracted', uniqueIPOs.length, 'IPOs!\n');
        console.log('='.repeat(80));

        // Display as formatted table
        uniqueIPOs.forEach((ipo, index) => {
            console.log(`\n📊 ${index + 1}. ${ipo.name}`);
            console.log(`   ├─ GMP: ${ipo.gmp}`);
            console.log(`   ├─ Total Subscription: ${ipo.totalSubscription}`);
            console.log(`   ├─ QIB: ${ipo.qib}x | NII: ${ipo.nii}x | RII: ${ipo.rii}x`);
            console.log(`   ├─ IPO Size: ${ipo.ipoSize} | Price: ₹${ipo.price}`);
            console.log(`   └─ Close Date: ${ipo.closeDate}`);
        });

        // Save to JSON file
        fs.writeFileSync('ipo-data.json', JSON.stringify(uniqueIPOs, null, 2));
        console.log('\n\n💾 Data saved to ipo-data.json');

        // Save to CSV
        const csvHeader = 'Name,GMP,Total Subscription,QIB,SHNI,BHNI,NII,RII,Anchor,IPO Size,Price,P/E,Close Date\n';
        const csvRows = uniqueIPOs.map(ipo =>
            `"${ipo.name}","${ipo.gmp}","${ipo.totalSubscription}","${ipo.qib}","${ipo.shni}","${ipo.bhni}","${ipo.nii}","${ipo.rii}","${ipo.anchor}","${ipo.ipoSize}","${ipo.price}","${ipo.pe}","${ipo.closeDate}"`
        ).join('\n');

        fs.writeFileSync('ipo-data.csv', csvHeader + csvRows);
        console.log('💾 Data saved to ipo-data.csv');

        return uniqueIPOs;

    } catch (error) {
        console.error('❌ Error:', error.message);
    }
}

scrapeIPOData();
