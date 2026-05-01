// server.js – OCR API with Tesseract.js
const express = require('express');
const cors = require('cors');
const multer = require('multer');
const Tesseract = require('tesseract.js');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// --------------- MIDDLEWARE ---------------
app.use(cors());                     // Allow requests from any origin
app.use(express.json());            // Parse JSON bodies (not really needed for form-data)

// --------------- MULTER CONFIG ---------------
// Store uploaded files temporarily in 'uploads/'
const uploadDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, 'uploads/');
    },
    filename: function (req, file, cb) {
        // Unique filename to avoid collisions
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        const ext = path.extname(file.originalname);
        cb(null, file.fieldname + '-' + uniqueSuffix + ext);
    }
});

// File filter: accept only common image types (and PDF? Tesseract.js works on images)
const fileFilter = (req, file, cb) => {
    const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/bmp', 'image/tiff', 'application/pdf'];
    if (allowedTypes.includes(file.mimetype)) {
        cb(null, true);
    } else {
        cb(new Error('Invalid file type. Only images (JPEG, PNG, GIF, BMP, TIFF) and PDF are allowed.'), false);
    }
};

const upload = multer({
    storage: storage,
    limits: {
        fileSize: 10 * 1024 * 1024, // 10 MB max
    },
    fileFilter: fileFilter
});

// --------------- ROUTES ---------------

// Root endpoint – health check
app.get('/', (req, res) => {
    res.send('OCR API Running');
});

// OCR endpoint
app.post('/ocr', upload.single('image'), async (req, res) => {
    try {
        // Check if file was uploaded
        if (!req.file) {
            return res.status(400).json({
                success: false,
                error: 'No file uploaded. Please send an image file with key "image".'
            });
        }

        const imagePath = req.file.path;

        // Perform OCR using Tesseract.js
        // You can optionally set language: req.body.lang || 'eng'
        const lang = req.body.lang || 'eng';  // default English

        const { data: { text } } = await Tesseract.recognize(imagePath, lang, {
            logger: info => console.log(info.status), // optional progress log
        });

        // Delete uploaded file after processing (to save disk space)
        fs.unlinkSync(imagePath);

        return res.json({
            success: true,
            text: text.trim()
        });

    } catch (error) {
        console.error('OCR Error:', error);
        // If a file exists, try to delete it
        if (req.file && req.file.path) {
            try {
                fs.unlinkSync(req.file.path);
            } catch (err) {
                // ignore
            }
        }
        return res.status(500).json({
            success: false,
            error: error.message || 'OCR processing failed.'
        });
    }
});

// Global error handler for Multer errors (e.g., file too large, wrong type)
app.use((err, req, res, next) => {
    if (err instanceof multer.MulterError) {
        return res.status(400).json({
            success: false,
            error: err.message
        });
    }
    if (err.message === 'Invalid file type. Only images (JPEG, PNG, GIF, BMP, TIFF) and PDF are allowed.') {
        return res.status(400).json({
            success: false,
            error: err.message
        });
    }
    return res.status(500).json({
        success: false,
        error: 'Internal server error'
    });
});

// Start server
app.listen(PORT, () => {
    console.log(`OCR API server running on port ${PORT}`);
});