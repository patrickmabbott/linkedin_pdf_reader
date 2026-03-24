import { PDFParse } from 'pdf-parse';

const pageMarking1Pattern = /^Page \d+ of \d+$/;

const pageMarking2Pattern = /^\-\- \d+ of \d+ \-\-$/;

/**
 * 		- Format: Full month and year start - Full month and year end or "Present" (n years m months)
		- Example: September 2023 - Present (2 years 5 months)
		- Exmaple: September 2022 - 2023 (1 year)
		- Example: January 2021 - September 2022 (1 year 9 months)
 */
const datePattern = /([A-Z][a-z]+ \d{4}|\d{4})\-([A-Z][a-z]+ \d{4}|\d{4}|\d{4}|Present)/;

const locationPattern = /^([a-zA-Z ]+)\,([a-zA-Z ]+)\,([a-zA-Z ]+)$/;

const sectionNotFoundError = " The following mandatory section was not found: ";

const getSectionStartByPattern = (sectionPattern, lines, startSearchLine, curSectionEnd = lines.length - 1) => {
    for(let curLineNum = startSearchLine; curLineNum <= curSectionEnd; curLineNum++) {
        if(sectionPattern.test(lines[curLineNum])) {
            return curLineNum;
        }
    }
    // If it reaches this point, the section was not found.
    return undefined;
}

/**
 * Process a section that is simply a one-per-line list.
 */
const processBasicSection = (lines, startLine, endLine) => {
    return lines.slice(startLine + 1, endLine);
}

/**
 * Simple function to extract lines of raw text to a single line.
 * Will not insert newlines by default, instead expecting the use case to make use of folding.
 * @param {} lines 
 * @param {*} startLine 
 * @param {*} endLine 
 * @returns 
 */
const processTextBlock = (lines, startLine, endLine, lineSeparatorReplacement = " ") => {
    let result = "";
    for(let lineNum = startLine; lineNum < endLine; lineNum++) {
        if(result.length > 0) {
            result += lineSeparatorReplacement;
        }
        result += lines[lineNum];
    }
    return result;
}

const processDegree = (rawText) => {
    console.log("🚀 ~ processDegree ~ rawText:", rawText)
    const topLevelParts = rawText.split("·").map(entry => entry.trim());
    const degreePart = topLevelParts[0];
    const timePart = topLevelParts[1].replace("(", "").replace(")", "").trim();
    console.log("🚀 ~ processDegree ~ timePart:", timePart)
    const degreeParts = degreePart.split(",").map(entry => entry.trim());
    console.log(`🚀 ~ processDegree ~ timePart.split("-"):`, timePart.split("-"))
    return {
        level: degreeParts[0],
        fieldOfStudy: degreeParts[1],
        start: timePart.split("-")[0].trim(),
        end: timePart.split("-")[1].trim()
    };
}

/**
 * Processes a location formatted as 
 * City, State, Country.
 * Example: San Diego, California, United States
 * @param {} rawText 
 * @returns 
 */
const processLocation = (rawText) => {
    const parts = rawText.split(",").map(entry => entry.trim())
    return {
        city: parts[0],
        state: parts[1],
        country: parts[2]
    };
}

/**
 * Processes a location formatted as 
 * City, State, Country.
 * Example: San Diego, California, United States
 * @param {} rawText 
 * @returns 
 */
const processDateString = (rawText) => {
    const parts = rawText.split("-").map(entry => entry.trim())
    const start = parts[0];
    const end = parts[1];

    const processDatePart = (datePart) => {
        if(datePart.toLowerCase() === "present") {
            return {
                isPresent: true
            };
        } else {
            const dateParts = datePart.split(" ");
            if(dateParts.length == 2) {
                return {
                    month: dateParts[0],
                    year: dateParts[1],
                    isPresent: false
                };
            } else if(dateParts.length == 1) {
                return {
                    month: undefined,
                    year: dateParts[0],
                    isPresent: false
                };
            }
        }
    }


    return {
        start: processDatePart(start),
        end: processDatePart(end)
    };
}


// Will read a pdf extract from linkedin and convert the text to pdf.
// This does depend upon a very specific order that linkedin exports put out,
// rather than parsing section by section.
export default async function extractFromPdf(pdfPath) {
    const parser = new PDFParse({ url: pdfPath });
    // Holds information extracted from the pdf in a more machine-readable format.
    // Note that variable names will match the general format of the doc, which is PascalCase, rather than
    // javascript-standard of camelCase.
    // Sections that were not found (and that don't simply cause the process to abort) will remain undefined
    // Example: (TODO: Paste example once generated.)
    const extract = {
        
    };

    const result = await parser.getText();
    parser.destroy();
    const rawText = result.text;
    const lines = rawText
        .split('\n')
        .map(line => line.trim())
        // Remove lines that act as page demarcation and blank lines.
        .filter(line => !line.match(pageMarking1Pattern) && !line.match(pageMarking2Pattern) && line.trim().length > 0)
        .filter(line => line.length > 0);

    // List of section headers, in their expected order.
    const sectionHeaders = ['Contact', 
        'Top Skills', 
        'Languages', 
        'Certifications', 
        'Honors-Award', 
        'Summary',
        'Experience',
        'Education'
    ];

    // Pre-determine section start points based upon headers.
    // For ease of reference, this will be extracted both as an ordered array and an unordered map.
    let tempSectionIdx = 0;
    let sectionArr = lines
        .map( (line, lineNum) => {
            if(!sectionHeaders.includes(line)) {
                return null;
            }
            return {
                name: line,
                lineNum,
                index: tempSectionIdx++
            }
        })
        .filter(line => line !== null);
    
    const sectionMap = new Map();
    sectionArr.forEach(element => {
        sectionMap.set(element.name, element);
    });

    // Make sure that all of the mandatory sections are present.
    const mandatorySections = ['Contact', 
        'Summary',
        'Experience',
        'Education'
    ];

    const optionalSections = [
        'Top Skills', 
        'Languages', 
        'Certifications', 
        'Honors-Award', 
    ]

    if(!mandatorySections.every( mandatorySection => sectionMap.has(mandatorySection))) {
        console.error("Missing some mandatory sections");
    }

    // The "Profile" section contains the resume owner's name, title, and location.
    // This section is a bit complex because it lacks an easy to header to identify it.
    // and location-based search is hard to find in javascript pdf-reader libraries.
    // So, going by the heuristic that the first date entry in the document is the third entry of the "Profile section"
    
    // Start the search at the beginning of the furthest section before "Summary", which is known to come after profile.
    const previousSection = 
        sectionArr[
            sectionMap.get("Summary").index - 1
        ];
    console.log("🚀 ~ extractFromPdf ~ previousSection:", previousSection)
    
    let profileSectionStart = getSectionStartByPattern(locationPattern, lines, previousSection.lineNum);
    if(profileSectionStart === undefined) {
        console.error(sectionNotFoundError + " Profile");
        return;
    }

    //The action profile section starts 2 entries before the "date" entry.
    profileSectionStart -= 2;

    const profileSectionEntry = {
        name: 'Profile',
        lineNum: profileSectionStart,
        index: previousSection.index + 1
    };
    // Insert this entry into the array at this position.
    sectionArr.splice(profileSectionEntry.index, 0, profileSectionEntry);
    sectionMap.set(profileSectionEntry.name, profileSectionEntry);

    //Add 1 to the index of later entries.
    sectionArr.map( (entry, idx) => {
        if(idx >= profileSectionEntry.index) {
            entry.index++;
        }
    })
    

    //Now that we have all of the section start points, process each of them.
    
    // First off, the contacts section.
    let currentSection = sectionMap.get("Contact");
    let lineNum = currentSection.lineNum;
    // The next line should be an email.
    extract.email = lines[++lineNum];
    // Then a linkedin url.
    extract.linkedinUrl = lines[++lineNum];

    // Process the various simple, optional sections that appear in the left panel.

    optionalSections.forEach( entry => {
        if(!sectionMap.has(entry)) {
            return;
        }
        const { name, index, lineNum} = sectionMap.get(entry);
        //Find where the next section starts.
        const nextSection = sectionArr[index + 1];
        const { lineNum: lastLine } = nextSection;
        // Remove spaces and other non-numeric characters from section names.
        const cleanedUpSectionName = name.replace(/[^a-zA-Z0-9]/g, '')
        extract[cleanedUpSectionName] = processBasicSection(lines, lineNum + 1, lastLine);
    });

    //Now, process the "Profile".
    extract.Profile = {
        name: lines[profileSectionStart],
        title: lines[profileSectionStart + 1],
        location: processLocation(lines[profileSectionStart + 2])
    };

    const summarySection = sectionMap.get("Summary");
    
    // Creating the "Summary" section as a single line of text by concatenating all lines
    // between the start of the section and "Experience"
    const experienceSection = sectionMap.get("Experience");

    extract.Summary = processTextBlock(lines, summarySection.lineNum + 1, experienceSection.lineNum);

    // Separating out the entries under experience is tough. The seemingly best approach is again to use date fields.
    // Location is also a potential candidate but location formatting may become complicated for remote positions.

    const educationSectionStart = sectionMap.get("Education").lineNum;

    extract.Experience = [];
    let sectionStarts = [];
    for(let lineNum = experienceSection.lineNum + 1; lineNum < educationSectionStart; lineNum++) {
        const curLine = lines[lineNum];
        if(datePattern.test(curLine)) {
            sectionStarts.push(lineNum - 2);
        }
    }

    //Now that we have the boundaries, process the individual lines.
    sectionStarts.forEach( (lineNum, idx) => {
        const nextEntryStart = idx < sectionStarts.length ? sectionStarts[idx + 1] : educationSectionStart;
        const experienceEntry = {
            Title: lines[lineNum], // Title
            Company: lines[lineNum + 1], // Company
            Dates: processDateString(lines[lineNum + 2]), // Dates
            Location: processLocation(lines[lineNum + 3]), // Location
            Summary: processTextBlock(lines, lineNum + 4, nextEntryStart - 1) // Summary
        };

        extract.Experience.push(experienceEntry);
    } );

    // Process Education section.
    extract.Education = [];
    for(let lineNum = educationSectionStart + 1; lineNum < lines.length; ) {
        const schoolName = lines[lineNum];
        const degreeEntry = processDegree(lines[lineNum + 1]);
        extract.Education.push({
            SchoolName: schoolName,
            Degree: degreeEntry
        });
        // Move to the next entry.
        lineNum += 2;
    }
    return extract;
}

const pdfPath = './example/linkedin_profile.pdf';

const extractedPdf = await extractFromPdf(pdfPath);

console.log(extractedPdf);