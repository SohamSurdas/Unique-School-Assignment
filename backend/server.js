// const express = require('express');
// const multer = require('multer');
// const cors = require('cors');
// const fs = require('fs').promises;
// const pdfParse = require('pdf-parse');
// const { GoogleGenerativeAI } = require('@google/generative-ai');

// const app = express();
// const PORT = 3001;

// // Configure multer for file uploads
// const upload = multer({
//   dest: 'uploads/',
//   limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
//   fileFilter: (req, file, cb) => {
//     if (file.mimetype === 'application/pdf' || file.mimetype === 'text/plain') {
//       cb(null, true);
//     } else {
//       cb(new Error('Only PDF and TXT files are allowed'));
//     }
//   }
// });

// // Middleware
// app.use(cors());
// app.use(express.json());

// // Initialize Gemini AI
// const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// // Extract text from file
// async function extractText(filePath, mimetype) {
//   if (mimetype === 'application/pdf') {
//     // const dataBuffer = await fs.readFile(filePath);
    
//     const data = await pdfParse(dataBuffer);
//     return data.text;
//   } else if (mimetype === 'text/plain') {
//     return await fs.readFile(filePath, 'utf8');
//   }
//   throw new Error('Unsupported file type');
// }

// // Analyze resume using Gemini
// async function analyzeResume(text) {
//   const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });

//   const prompt = `
// Analyze the following resume and extract structured information. Return your response as a valid JSON object with the following structure:

// {
//   "skills": ["skill1", "skill2", ...],
//   "education": [
//     {
//       "degree": "degree name",
//       "institution": "institution name",
//       "year": "year or date range"
//     }
//   ],
//   "workExperience": [
//     {
//       "position": "job title",
//       "company": "company name",
//       "duration": "time period",
//       "description": "brief description of responsibilities"
//     }
//   ]
// }

// Also provide a brief summary (2-3 paragraphs) of the candidate's profile, highlighting their key strengths, experience level, and potential fit for roles.

// Resume text:
// ${text}

// Return two parts:
// 1. First, provide the summary as plain text
// 2. Then provide the JSON object

// Format your response as:
// SUMMARY:
// [your summary here]

// JSON:
// [your json object here]
// `;

//   const result = await model.generateContent(prompt);
//   const response = await result.response;
//   const fullText = response.text();

//   // Parse the response
//   const summaryMatch = fullText.match(/SUMMARY:\s*([\s\S]*?)(?=JSON:)/);
//   const jsonMatch = fullText.match(/JSON:\s*([\s\S]*)/);

//   let summary = 'Analysis completed successfully.';
//   let analysis = {
//     skills: [],
//     education: [],
//     workExperience: []
//   };

//   if (summaryMatch) {
//     summary = summaryMatch[1].trim();
//   }

//   if (jsonMatch) {
//     try {
//       const jsonText = jsonMatch[1].trim();
//       // Remove markdown code blocks if present
//       const cleanJson = jsonText.replace(/```json\s*|\s*```/g, '');
//       analysis = JSON.parse(cleanJson);
//     } catch (error) {
//       console.error('Error parsing JSON:', error);
//       // Fallback: try to extract from the entire response
//       try {
//         const jsonStart = fullText.indexOf('{');
//         const jsonEnd = fullText.lastIndexOf('}') + 1;
//         if (jsonStart !== -1 && jsonEnd > jsonStart) {
//           analysis = JSON.parse(fullText.substring(jsonStart, jsonEnd));
//         }
//       } catch (fallbackError) {
//         console.error('Fallback parsing failed:', fallbackError);
//       }
//     }
//   }

//   return { summary, analysis };
// }

// // API endpoint for resume analysis
// app.post('/api/analyze', upload.single('resume'), async (req, res) => {
//   let filePath = null;

//   try {
//     if (!req.file) {
//       return res.status(400).json({ error: 'No file uploaded' });
//     }

//     filePath = req.file.path;

//     // Extract text from the file
//     const text = await extractText(filePath, req.file.mimetype);

//     if (!text || text.trim().length === 0) {
//       return res.status(400).json({ error: 'Could not extract text from file' });
//     }

//     // Analyze resume with Gemini
//     const result = await analyzeResume(text);

//     // Clean up uploaded file
//     await fs.unlink(filePath);
//     filePath = null;

//     res.json(result);
//   } catch (error) {
//     console.error('Error analyzing resume:', error);
    
//     // Clean up file if it exists
//     if (filePath) {
//       try {
//         await fs.unlink(filePath);
//       } catch (unlinkError) {
//         console.error('Error deleting file:', unlinkError);
//       }
//     }

//     res.status(500).json({ 
//       error: 'Failed to analyze resume',
//       details: error.message 
//     });
//   }
// });

// // Health check endpoint
// app.get('/api/health', (req, res) => {
//   res.json({ status: 'ok', message: 'Resume Analyzer API is running' });
// });

// app.listen(PORT, () => {
//   console.log(`Server running on http://localhost:${PORT}`);
//   console.log('Make sure to set GEMINI_API_KEY environment variable');
// });

const express = require('express');
const multer = require('multer');
const cors = require('cors');
const fs = require('fs').promises;
const { GoogleGenerativeAI } = require('@google/generative-ai');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3001;

// Configure multer for file uploads
const upload = multer({
  dest: 'uploads/',
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'application/pdf' || file.mimetype === 'text/plain') {
      cb(null, true);
    } else {
      cb(new Error('Only PDF and TXT files are allowed'));
    }
  }
});

// Middleware
app.use(cors());
app.use(express.json());

// Initialize Gemini AI
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// Extract text from file using Gemini's native PDF support
async function extractText(filePath, mimetype) {
  if (mimetype === 'text/plain') {
    return await fs.readFile(filePath, 'utf8');
  } else if (mimetype === 'application/pdf') {
    // Read PDF as buffer and let Gemini handle it
    const pdfBuffer = await fs.readFile(filePath);
    return {
      isPdf: true,
      buffer: pdfBuffer
    };
  }
  throw new Error('Unsupported file type');
}

// Analyze resume using Gemini
async function analyzeResume(fileData, mimetype) {
  const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });

  const prompt = `
Analyze the following resume and extract structured information. Return your response as a valid JSON object with the following structure:

{
  "skills": ["skill1", "skill2", ...],
  "education": [
    {
      "degree": "degree name",
      "institution": "institution name",
      "year": "year or date range"
    }
  ],
  "workExperience": [
    {
      "position": "job title",
      "company": "company name",
      "duration": "time period",
      "description": "brief description of responsibilities"
    }
  ]
}

Also provide a brief summary (2-3 paragraphs) of the candidate's profile, highlighting their key strengths, experience level, and potential fit for roles.

Format your response as:
SUMMARY:
[your summary here]

JSON:
[your json object here]
`;

  let result;
  
  if (typeof fileData === 'object' && fileData.isPdf) {
    // Handle PDF with Gemini's native PDF support
    const pdfPart = {
      inlineData: {
        data: fileData.buffer.toString('base64'),
        mimeType: 'application/pdf'
      }
    };
    result = await model.generateContent([prompt, pdfPart]);
  } else {
    // Handle text file
    const fullPrompt = `${prompt}\n\nResume text:\n${fileData}`;
    result = await model.generateContent(fullPrompt);
  }

  const response = await result.response;
  const fullText = response.text();

  // Parse the response
  const summaryMatch = fullText.match(/SUMMARY:\s*([\s\S]*?)(?=JSON:)/);
  const jsonMatch = fullText.match(/JSON:\s*([\s\S]*)/);

  let summary = 'Analysis completed successfully.';
  let analysis = {
    skills: [],
    education: [],
    workExperience: []
  };

  if (summaryMatch) {
    summary = summaryMatch[1].trim();
  }

  if (jsonMatch) {
    try {
      const jsonText = jsonMatch[1].trim();
      // Remove markdown code blocks if present
      const cleanJson = jsonText.replace(/```json\s*|\s*```/g, '').trim();
      analysis = JSON.parse(cleanJson);
    } catch (error) {
      console.error('Error parsing JSON:', error);
      // Fallback: try to extract from the entire response
      try {
        const jsonStart = fullText.indexOf('{');
        const jsonEnd = fullText.lastIndexOf('}') + 1;
        if (jsonStart !== -1 && jsonEnd > jsonStart) {
          analysis = JSON.parse(fullText.substring(jsonStart, jsonEnd));
        }
      } catch (fallbackError) {
        console.error('Fallback parsing failed:', fallbackError);
      }
    }
  }

  return { summary, analysis };
}

// API endpoint for resume analysis
app.post('/api/analyze', upload.single('resume'), async (req, res) => {
  let filePath = null;

  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    filePath = req.file.path;

    // Extract text from the file
    const fileData = await extractText(filePath, req.file.mimetype);

    // For text files, check if content exists
    if (typeof fileData === 'string' && (!fileData || fileData.trim().length === 0)) {
      return res.status(400).json({ error: 'Could not extract text from file' });
    }

    // Analyze resume with Gemini
    const result = await analyzeResume(fileData, req.file.mimetype);

    // Clean up uploaded file
    await fs.unlink(filePath);
    filePath = null;

    res.json(result);
  } catch (error) {
    console.error('Error analyzing resume:', error);
    
    // Clean up file if it exists
    if (filePath) {
      try {
        await fs.unlink(filePath);
      } catch (unlinkError) {
        console.error('Error deleting file:', unlinkError);
      }
    }

    res.status(500).json({ 
      error: 'Failed to analyze resume',
      details: error.message 
    });
  }
});

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'Resume Analyzer API is running' });
});

// Create uploads directory if it doesn't exist
const uploadsDir = './uploads';
fs.access(uploadsDir).catch(() => {
  fs.mkdir(uploadsDir);
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
  console.log('Make sure to set GEMINI_API_KEY environment variable');
  
  if (!process.env.GEMINI_API_KEY) {
    console.error('WARNING: GEMINI_API_KEY is not set in .env file');
  }
});