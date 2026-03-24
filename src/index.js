import extractFromPdf from './pdfConverter.js';
import fs from 'fs/promises';


const pdfPath = './example/linkedin_profile.pdf';

const extractedPdf = await extractFromPdf(pdfPath);

console.log(extractedPdf);

// Also write the result to a json file within the example directory.

fs.writeFile('./example/extracted_linkedin_profile.json', JSON.stringify(extractedPdf, null, 2));