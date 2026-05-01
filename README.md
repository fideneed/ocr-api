# OCR API

A simple OCR API built with Node.js, Express, and Tesseract.js.

## API Endpoint
- **POST /ocr**  
  - Accepts `multipart/form-data` with a file field named `image`.
  - Returns JSON: `{ "success": true, "text": "extracted text" }`

## How to Run Locally
1. Clone the repo.
2. Run `npm install`
3. Run `npm start`
4. Server runs on `http://localhost:3000`

## Deployed on Render
[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com)

Live URL: `https://your-app.onrender.com`