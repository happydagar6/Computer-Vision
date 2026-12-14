# Roadexpress Freight — Document Scanner & Verification System

> **Language / Runtime Constraint:** 100% JavaScript (ES6+ ESM on Node.js + Next.js React). No Python.
> **Environment Verified:** Node.js `v24.16.0` | pnpm `12.18.0` | Windows
> **Design Goal:** A clean, lightweight, production-minded Computer Vision + AI document verification app tailored for **Roadexpress Freight** (Invoices, E-Way Bills, Lorry Receipts/Bilty, Proof of Delivery, Vehicle RC/DL) without unnecessary bloat.

---

## 1. Living Phase Tracker (Progress Memory)

Update checkboxes as each phase is completed so any future session immediately knows the exact project state.

- [ ] **Phase 0:** Environment, Project Init, MongoDB & Sample Test Pack
- [ ] **Phase 1:** Backend Core, File Upload (`Multer`) & PDF Normalization (`pdf-to-img`)
- [ ] **Phase 2:** Computer Vision Preprocessing Pipeline (`Sharp` + `@techstark/opencv-js`)
- [ ] **Phase 3:** Hybrid Extraction (`Tesseract.js` OCR + Vision AI + `Zod` + Box Matching)
- [ ] **Phase 4:** Freight Verification Engine & Audit API (`Mongoose` + Deterministic Rules)
- [ ] **Phase 5:** Frontend Split-Screen Review Dashboard (`Next.js` + `<canvas>` + `Zustand` + `TanStack Query`)
- [ ] **Phase 6:** Edge-Case Hardening, Testing & Interview Demo Polish

---

## 2. Tech Stack Audit & Key Engineering Decisions

Your proposed 20-item JavaScript stack is **95% complete and well-chosen**. Below are the 4 critical details added so you avoid hidden traps during implementation:

| Layer                   | Technology                                                       | Role & Critical Implementation Note                                                                                                                                                                                                                                                                      |
| :---------------------- | :--------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Runtime & Modules**   | Node.js `v24.16+` (ES6+ ESM)                                     | Set `"type": "module"` in `backend/package.json`. Modern `pdf-to-img`, `openai`, and `@google/genai` work cleanly with ES `import/export`.                                                                                                                                                               |
| **Package Manager**     | `pnpm` (`v12.18+`)                                               | Manage `backend/` and `frontend/` separately. Keep them independent (no complex monorepo config needed).                                                                                                                                                                                                 |
| **Backend Server**      | `express`, `cors`, `dotenv`                                      | REST API + `express.json()` + centralized JSON error handler (especially for Multer file size/type errors).                                                                                                                                                                                              |
| **Upload & Assets**     | `multer` + Local `/uploads` folder                               | **Addition:** Multer `memoryStorage()` keeps uploads in RAM only for that request. Save `original.png` and `processed.png` to `backend/uploads/<scanId>/` and serve via `express.static('/uploads')`. Store only URLs in MongoDB (never multi-MB base64 strings).                                        |
| **PDF Normalization**   | `pdf-to-img` + `@napi-rs/canvas`                                 | **Important:** Ensure `@napi-rs/canvas` is installed (Rust/Skia prebuilt binary for Windows; avoids legacy `node-canvas` C++/Python build failures). Render at `scale: 2.0` and cap MVP to Page 1 (or first 2 pages).                                                                                    |
| **Image Prep**          | `sharp`                                                          | Auto-rotates mobile EXIF orientation (`.rotate()`), resizes to max `1600px` width, computes brightness stats, and exports 4-channel RGBA raw pixels for OpenCV.                                                                                                                                          |
| **Computer Vision**     | `@techstark/opencv-js`                                           | Runs real CV algorithms in WASM: Laplacian blur detection, glare check, Canny + Contours + 4-point Perspective Warp (deskew), CLAHE contrast boost, and HSV ink segmentation for stamp/signature detection. **Always call `.delete()` on every `cv.Mat` in `try/finally` to prevent WASM memory leaks.** |
| **Local OCR**           | `tesseract.js`                                                   | **Important:** Reuse a singleton worker across requests (avoids 2–4s reload overhead per scan). Run OCR **after** CV deskewing so `(x0, y0, x1, y1)` bounding boxes match `processed.png` 1:1.                                                                                                           |
| **Vision AI**           | `openai` (`gpt-6-luna`)                                          | Receives `processed.png` + Tesseract raw OCR text via OpenAI Responses API (`responses.parse`) to classify document type and extract structured freight fields. Cost-efficient multimodal model with native vision and strict JSON output support.                                                       |
| **Schema Validation**   | `zod`                                                            | Enforces strict structured JSON from the Vision LLM and validates API `PATCH` payloads.                                                                                                                                                                                                                  |
| **Field-to-Box Linker** | Custom `fieldMatcher.js`                                         | **Addition:** Vision LLMs return JSON text values, not pixel coordinates. `fieldMatcher.js` fuzzy-matches each AI-extracted field back to Tesseract word bounding boxes so clicking a field highlights it on `<canvas>`.                                                                                 |
| **Verification**        | Custom JS Rules (`verifier.js`)                                  | Deterministic freight checks: GSTIN regex + Mod-36 checksum, PAN match, Vehicle RC format, E-Way Bill 12-digit + expiry check, Invoice tax math, OCR-vs-AI hallucination check, POD ink/stamp check, and composite score.                                                                                |
| **Database**            | MongoDB + `mongoose`                                             | Stores scan records, CV metrics, OCR words, extracted fields, verification check results, and human approval audit logs. Connects to local MongoDB (`mongodb://127.0.0.1:27017/roadexpress_scanner`) and inspected via MongoDB Compass.                                                                  |
| **Frontend**            | Next.js (App Router, JS only — no TypeScript)                    | Clean `.jsx`/`.js` React components styled with Tailwind CSS + `lucide-react`.                                                                                                                                                                                                                           |
| **Interactive Viewer**  | HTML5 `<canvas>` + `zustand` + `@tanstack/react-query`           | `<canvas>` renders the image and scales OCR bounding boxes cleanly to display width; Zustand handles active field & Original/Processed toggle; TanStack Query manages upload mutations and history cache.                                                                                                |

---

## 3. Clean, Minimal File Structure

```text
Computer Vision Project/
├── ARCHITECTURE_AND_PLAN.md          # This blueprint & living progress checklist
├── README.md                         # Setup & demo guide (created in Phase 6)
├── backend/
│   ├── .env                          # Local secrets (PORT, MONGO_URI, AI_API_KEY)
│   ├── .env.example                  # Committed env template
│   ├── package.json                  # "type": "module"
│   ├── uploads/                      # Persisted scan images (<scanId>/original.png & processed.png)
│   └── src/
│       ├── index.js                  # Express app, middleware, static /uploads, DB startup
│       ├── config/
│       │   └── db.js                 # Mongoose connection setup
│       ├── models/
│       │   └── DocumentScan.js       # MongoDB schema for scan history, CV, OCR, fields & audit
│       ├── middleware/
│       │   └── upload.js             # Multer memoryStorage + MIME/size guards (JPG, PNG, WEBP, PDF)
│       ├── routes/
│       │   └── documentRoutes.js     # REST endpoints (/scan, /, /:id, /:id/approve, /:id)
│       └── services/
│           ├── pdfService.js         # PDF buffer -> high-res PNG buffer(s)
│           ├── cvPipeline.js         # Sharp + OpenCV.js: blur, glare, 4-corner deskew, CLAHE, stamp ink
│           ├── ocrService.js         # Singleton Tesseract.js worker -> text + words + bboxes
│           ├── aiExtractor.js        # Vision LLM + Zod schema -> classification + structured JSON
│           ├── fieldMatcher.js       # Maps AI field values -> matching Tesseract pixel boxes
│           └── verifier.js           # Deterministic freight validation rules + composite verdict
└── frontend/
    ├── .env.local                    # NEXT_PUBLIC_API_URL=http://localhost:5000
    ├── package.json                  # Next.js, React, Tailwind, TanStack Query, Zustand, Lucide
    └── src/
        ├── app/
        │   ├── layout.js             # App shell + Navbar + React Query Provider
        │   ├── page.js               # Main split-screen Scanner & Verification Workspace
        │   └── history/
        │       └── page.js           # Filterable Scan History table
        ├── lib/
        │   └── api.js                # Fetch wrappers for backend API
        ├── store/
        │   └── useScannerStore.js    # Zustand UI state (selectedField, viewMode, showBoxes)
        └── components/
            ├── Providers.jsx         # Client QueryClientProvider wrapper
            ├── Navbar.jsx            # Clean navigation (Scanner / History)
            ├── UploadDropzone.jsx    # File upload + live stage progress indicator
            ├── DocumentCanvas.jsx    # <canvas> renderer + Original/CV toggle + clickable boxes
            └── VerificationPanel.jsx # Verdict badge, CV gauges, rule checks, editable fields, Approve/Reject
```

---

## 4. End-to-End Architecture & Logic Walkthrough

```text
[1. Upload (JPG/PNG/PDF)]
        │  Multer (memory) + pdf-to-img (if PDF -> PNG @ scale 2.0)
        ▼
[2. CV Preprocessing (Sharp + OpenCV.js)]
        │  a) EXIF auto-rotate + resize (max width 1600px) -> save original.png
        │  b) Blur check (Laplacian variance) + Brightness/Glare check
        │  c) Edge detect (Canny) -> Contours -> 4-point Perspective Deskew (safe fallback if no outer border)
        │  d) Save clean deskewed processed.png + generate CLAHE high-contrast buffer for OCR
        │  e) HSV color segmentation + stroke contour density -> Stamp / Signature detection (for POD/LR)
        ▼
[3. Hybrid Extraction (Tesseract.js + Vision AI + Zod)]
        │  a) Tesseract runs on processed/enhanced image -> rawText + words[{ text, confidence, bbox }]
        │  b) Vision LLM receives processed.png + rawText -> classifies docType & extracts strict Zod JSON
        │  c) fieldMatcher.js maps each extracted field back to OCR word bbox coordinates
        ▼
[4. Automated Freight Verification Engine (Pure JS)]
        │  a) Format & Checksum: GSTIN (15-char + Mod-36), PAN, Vehicle RC, 12-digit E-Way Bill
        │  b) Date Rules: E-Way Bill validUpto >= today; doc date valid
        │  c) Math Rules: subtotal + cgst + sgst + igst == grandTotal (±1 INR tolerance)
        │  d) Grounding: AI-extracted critical IDs exist in Tesseract rawText
        │  e) Quality & POD Proof: Blur/Glare threshold + POD stamp/signature presence
        │  f) Verdict: VERIFIED (Green) | NEEDS_REVIEW (Yellow) | REJECTED (Red) + Score (0–100)
        ▼
[5. MongoDB Persistence + Interactive Next.js Dashboard]
           Save scan in MongoDB -> Split-screen <canvas> bounding boxes + editable review & audit log
```

### Key Algorithmic Logic Explained Simply

1. **Blur Detection (Variance of Laplacian):**
   - Sharp text edges have sudden jumps from dark ink to white paper. Blurry photos have smooth, gradual transitions.
   - `cv.Laplacian` computes the second derivative (rate of change of edges) across the grayscale image.
   - Computing `cv.meanStdDev` and squaring the standard deviation gives the **Laplacian Variance**.
   - Typical threshold: `< 60` = Too Blurry (`REJECT`/`WARN`), `60–120` = Slightly Soft, `> 120` = Sharp. _(Calibrate using your real test photos in Phase 2!)_

2. **4-Corner Perspective Deskewing (Scanner Effect):**
   - `cv.cvtColor` (RGBA -> Gray) -> `cv.GaussianBlur` (smooth paper texture) -> `cv.Canny` (edges) -> `cv.dilate` (connect broken borders) -> `cv.findContours`.
   - Sort contours by area descending; look at the top 5 largest contours and run `cv.approxPolyDP` to approximate polygons.
   - If a 4-vertex polygon covers `> 20%` of the image area, order its corners `(Top-Left, Top-Right, Bottom-Right, Bottom-Left)` using `(x + y)` sums and `(y - x)` differences, then apply `cv.getPerspectiveTransform` + `cv.warpPerspective` to flatten the document.
   - **Critical Fallback:** Digital PDFs or tightly cropped photos often have no outer table border, so no 4-corner contour exists. In that case, **keep the full normalized image** without cropping and set `cvMetrics.perspectiveCorrected = false`.

3. **Stamp & Signature Ink Detection (HSV Color Space):**
   - RGB values shift heavily under yellow office lights vs. daylight, making RGB stamp detection fragile.
   - Convert `processed.png` to **HSV** (`Hue`, `Saturation`, `Value`).
   - Blue/purple ink stamps stay inside a predictable Hue + high Saturation band (`cv.inRange`), and red ink stamps sit near Hue `0–10` or `170–180`.
   - Combine colored ink pixel ratio with dark pen-stroke contour count in the lower half of the document to produce `stampDetected` and `signatureDetected` signals for Proof of Delivery (POD) and Lorry Receipts (LR).

4. **Canvas Bounding Box Scaling (Frontend):**
   - Backend stores `imageDimensions: { width, height }` of `processed.png` alongside every field's `bbox: { x0, y0, x1, y1 }`.
   - On the frontend, `<canvas>` renders at responsive CSS width `displayWidth` (with `devicePixelRatio` sharpness).
   - Scale factor: `scale = displayWidth / imageDimensions.width`.
   - Drawn box coordinates: `(x0 * scale, y0 * scale, (x1 - x0) * scale, (y1 - y0) * scale)`.
   - Clicking on `<canvas>` divides click `(mouseX, mouseY)` by `scale` and checks which field `bbox` contains that point -> selects the field in Zustand!

---

## 5. Freight Document Types & Verification Rules

Target document types tailored to **Roadexpress Freight**:

1. **`INVOICE`** (GST Tax Invoice) — Seller/Buyer GSTIN, Invoice No, Date, Subtotal, CGST/SGST/IGST, Grand Total.
2. **`EWAY_BILL`** (E-Way Bill) — 12-digit EWB No, Generated Date, Valid Upto Date, Supplier GSTIN, Vehicle No, Total Value.
3. **`LR`** (Lorry Receipt / Consignment Note / Bilty) — LR No, Date, Consignor, Consignee, Origin, Destination, Vehicle No, Packages/Weight, Freight Amount.
4. **`POD`** (Proof of Delivery) — Reference LR/Invoice No, Delivery Date, Receiver Name, Stamp/Signature CV Check.
5. **`VEHICLE_DOC`** (RC / Driver License) — Registration No / DL No, Owner/Holder Name, Validity/Expiry Date.
6. **`OTHER`** (Generic Document Fallback) — Title/Reference ID, Date, Key Parties, Summary text (so "any document" never crashes).

### Verification Verdict Logic

- **Critical Failure (`REJECTED`, score < 50):**
  - Unreadable severe blur (`laplacianVariance < 40`)
  - Invalid GSTIN checksum when GSTIN is required/present
  - Expired E-Way Bill (`validUpto < today`)
  - Major Invoice tax math mismatch (`|computed - grandTotal| > 1.0`)
- **Needs Human Review (`NEEDS_REVIEW`, score 50–79):**
  - Moderate blur or glare warning
  - Any critical field failed OCR-vs-AI grounding cross-check (AI read something Tesseract didn't clearly see)
  - `POD` or `LR` with no stamp/signature detected by CV
  - Missing non-fatal optional field
- **Verified (`VERIFIED`, score >= 80):**
  - Clean CV quality, all applicable deterministic checks pass, and critical fields grounded in OCR.

---

## 6. REST API Contract & Database Schema

### REST Endpoints (`/api/documents`)

- `POST /api/documents/scan` — Multipart form-data (`file`). Runs full PDF -> CV -> OCR -> AI -> Verifier pipeline, saves images + MongoDB record, returns full scan JSON (`201`).
- `GET /api/documents` — Lists scans (sorted newest first, supports `?status=VERIFIED|NEEDS_REVIEW|REJECTED` & `?docType=...` & `?search=...`).
- `GET /api/documents/:id` — Returns complete details of a single scan (including OCR boxes & rules).
- `PATCH /api/documents/:id/approve` — Accepts Zod-validated `{ decision: "APPROVED" | "REJECTED", correctedFields?, reviewerNotes? }`, updates record, and pushes an entry to `auditLog`.
- `DELETE /api/documents/:id` — Deletes scan record + cleans up its `/uploads/<scanId>/` folder.

### `DocumentScan` MongoDB Schema (Mongoose)

```javascript
{
  originalFileName: String,
  mimeType: String,
  fileSizeBytes: Number,
  images: {
    originalUrl: String,       // "/uploads/<id>/original.png"
    processedUrl: String,      // "/uploads/<id>/processed.png"
    width: Number,
    height: Number
  },
  cvMetrics: {
    laplacianVariance: Number, // Blur score
    isBlurry: Boolean,
    brightnessMean: Number,
    glareRatio: Number,
    hasGlare: Boolean,
    perspectiveCorrected: Boolean,
    stampOrSignatureDetected: Boolean,
    inkPixelRatio: Number
  },
  ocrSummary: {
    averageConfidence: Number,
    wordCount: Number,
    rawText: String
  },
  docType: String,             // INVOICE | EWAY_BILL | LR | POD | VEHICLE_DOC | OTHER
  classificationConfidence: Number,
  extractedFields: [           // Array makes canvas highlighting & inline editing uniform!
    {
      key: String,             // e.g. "gstin", "invoiceNumber", "grandTotal"
      label: String,           // e.g. "Supplier GSTIN"
      value: String,
      confidence: Number,
      ocrMatched: Boolean,
      bbox: { x0: Number, y0: Number, x1: Number, y1: Number } // null if not matched
    }
  ],
  verification: {
    verdict: String,           // VERIFIED | NEEDS_REVIEW | REJECTED
    overallScore: Number,      // 0 to 100
    checks: [
      {
        ruleId: String,        // e.g. "GSTIN_CHECKSUM", "TAX_MATH", "POD_STAMP"
        label: String,
        status: String,        // PASS | WARN | FAIL
        message: String
      }
    ]
  },
  reviewStatus: String,        // PENDING_REVIEW | APPROVED | REJECTED_BY_HUMAN
  auditLog: [
    {
      action: String,
      notes: String,
      updatedFields: Object,
      timestamp: Date
    }
  ],
  processingTimeMs: Number
}
```

_(Notice: storing `extractedFields` as an array of `{ key, label, value, ocrMatched, bbox }` makes rendering the UI form, highlighting `<canvas>` boxes, and editing values completely uniform across all document types!)_

---

## 7. Phased Implementation Plan (Step-by-Step)

### Phase 0: Environment, Project Init & Test Pack (Target: ~2–3 Hours)

5. **Verify Local MongoDB Service:** Confirm MongoDB Compass connects to `mongodb://127.0.0.1:27017` (ensure local MongoDB Community Server `mongod` is running, not just the Compass GUI).
6. **Backend Init:** Inside `backend/`, run `pnpm init`, set `"type": "module"` in `package.json`, add `"dev": "node --watch src/index.js"`, and install `express`, `cors`, `dotenv`, `multer`, `mongoose`, `zod`, `sharp`, `pdf-to-img`, `@napi-rs/canvas`, `@techstark/opencv-js`, `tesseract.js`, and `openai`. Run `pnpm approve-builds` if `pnpm` prompts for native/prebuilt binaries (`sharp`, `@napi-rs/canvas`).
7. **Frontend Init:** From root, run `pnpm create next-app@latest frontend --js --tailwind --eslint --app --src-dir --import-alias "@/*" --use-pnpm` (App Router, **JavaScript**, Tailwind CSS — no TypeScript) and inside `frontend/` install `@tanstack/react-query`, `zustand`, and `lucide-react`.
8. **Environment & Root Setup:** Create `backend/.env` (`PORT=5000`, `MONGO_URI=mongodb://127.0.0.1:27017/roadexpress_scanner`, `OPENAI_API_KEY=...`, `OPENAI_MODEL=gpt-6-luna`), `backend/.env.example`, `frontend/.env.local` (`NEXT_PUBLIC_API_URL=http://localhost:5000`), and root `.gitignore`.
9. **Build Sample Test Pack:** Collect/create 5–6 realistic test files in a local `test-docs/` folder (gitignored):
   - 1 clean digital GST Invoice PDF
   - 1 angled/tilted phone photo of a physical Invoice or Lorry Receipt
   - 1 deliberately blurry photo
   - 1 POD with blue/red stamp & signature + 1 POD without stamp
  - 1 E-Way Bill (plus a tampered/expired test copy to verify rules fire!)
- **Phase 0 Gate:** Both `backend` (`GET /api/health` -> `200 OK` + MongoDB connected + `sharp` working) and `frontend` (`http://localhost:3000`) boot cleanly with zero errors.

### Phase 1: Backend Core, Upload & PDF Normalization (Target: ~2–3 Hours)

1. Implement `backend/src/config/db.js` and `backend/src/models/DocumentScan.js`.
2. Implement `backend/src/middleware/upload.js` with `multer.memoryStorage()`, 10 MB limit, and MIME filtering (`image/jpeg`, `image/png`, `image/webp`, `application/pdf`).
3. Implement `backend/src/services/pdfService.js` using `pdf-to-img` to convert PDF buffers into high-res PNG buffer(s) (`scale: 2.0`), returning a standardized PNG buffer for page 1 (and recording page count).
4. Wire `POST /api/documents/scan` stub in `backend/src/routes/documentRoutes.js` to accept a file, normalize PDF/Image, save `original.png` into `backend/uploads/<scanId>/`, and return the URL.
5. Add centralized JSON error middleware in `backend/src/index.js` + static `/uploads` serving.

- **Phase 1 Gate:** Upload both a `.jpg` and a `.pdf` in Postman -> receive `200/201` JSON and open `http://localhost:5000/uploads/<id>/original.png` in browser.

### Phase 2: Pure-JS Computer Vision Pipeline (Target: ~4–5 Hours)

1. Create `backend/src/services/cvPipeline.js` with safe async OpenCV WASM initialization (`getOpenCv()`).
2. **Sharp Normalization:** `.rotate()` (EXIF fix), `.resize({ width: 1600, withoutEnlargement: true })`, save `original.png`, extract `.stats()` (brightness/contrast), and export `.ensureAlpha().raw()` buffer.
3. **Blur & Glare Metrics:** Convert RGBA -> Grayscale `cv.Mat`, compute Laplacian Variance (`isBlurry`), and count over-exposed white pixels (`> 245`) for `glareRatio`. Wrap all `cv.Mat` operations in `try/finally` with `.delete()`.
4. **4-Corner Document Detection & Deskew:** `GaussianBlur` -> `Canny` -> `dilate` -> `findContours` -> `approxPolyDP`. If valid 4-point contour (>20% area), order corners and `warpPerspective` into `processed.png`; otherwise keep normalized image (`perspectiveCorrected: false`).
5. **Contrast & Ink/Stamp Detection:** Generate OCR-enhanced buffer (grayscale + CLAHE contrast + threshold/sharpen), and run HSV color segmentation (`cv.inRange` for blue/purple/red ink) + dark stroke contour density on the color deskewed image for `stampOrSignatureDetected`.
6. Persist `processed.png` to `uploads/<scanId>/processed.png` and return `{ originalBuffer, processedBuffer, ocrReadyBuffer, width, height, cvMetrics }`.

- **Phase 2 Gate:** Test with a tilted phone photo and a blurry photo in Postman. Visually compare `original.png` vs `processed.png` (tilted doc becomes straight!) and verify `laplacianVariance` drops sharply on the blurry photo.

### Phase 3: Hybrid Extraction — OCR + Vision AI + Zod + Bounding Boxes (Target: ~4–5 Hours)

1. Create `backend/src/services/ocrService.js` with a cached singleton `tesseract.js` worker (`eng`). Extract `rawText`, `averageConfidence`, and filtered word boxes `{ text, confidence, bbox: { x0, y0, x1, y1 } }`.
2. Create `backend/src/services/aiExtractor.js`:
   - Define strict `zod` schemas covering `docType`, `classificationConfidence`, and extracted freight fields (`key`, `label`, `value`).
   - Send `processed.png` (base64 data URL) + `ocrSummary.rawText` to OpenAI (`gpt-6-luna` via `openai.responses.parse` + `zodTextFormat`) with clear freight extraction instructions.
   - Validate response via `zod.safeParse()`.
3. Create `backend/src/services/fieldMatcher.js` to match each extracted field value against Tesseract word boxes (exact match -> normalized alphanumeric match -> multi-word union bounding box merge).
4. Wire Steps 1–3 inside `POST /api/documents/scan`.

- **Phase 3 Gate:** Scan an invoice and an LR in Postman -> JSON response contains classified `docType`, clean structured fields, `ocrMatched` flags, and real `{ x0, y0, x1, y1 }` coordinates.

### Phase 4: Deterministic Freight Verification Engine & Audit API (Target: ~3–4 Hours)

1. Create `backend/src/services/verifier.js` containing pure, unit-testable functions:
   - `verifyGstin(gstin)` (15-char regex + Mod-36 checksum)
   - `verifyPanConsistency(pan, gstin)`
   - `verifyVehicleNumber(regNo)`
   - `verifyEwayBill(ewbNo, validUpto)` (12-digit + expiry check)
   - `verifyInvoiceMath(subtotal, cgst, sgst, igst, grandTotal)`
   - `verifyQualityAndProof(docType, cvMetrics, extractedFields)` (blur/glare + POD stamp/signature + OCR grounding)
   - `computeVerdict(checks)` -> returns `{ verdict, overallScore, checks }`.
2. Save complete `DocumentScan` document to MongoDB in `POST /api/documents/scan`.
3. Implement `GET /api/documents`, `GET /api/documents/:id`, `PATCH /api/documents/:id/approve` (Zod-validated manual edits + audit trail), and `DELETE /api/documents/:id`.

- **Phase 4 Gate:** Run valid + tampered test documents in Postman, verify `VERIFIED` vs `NEEDS_REVIEW` vs `REJECTED` verdicts, test `PATCH /approve`, and inspect saved records in MongoDB Compass.

### Phase 5: Frontend Interactive Dashboard (`Next.js`) (Target: ~5–7 Hours)

1. Set up `Providers.jsx` (`QueryClientProvider`), `Navbar.jsx`, `lib/api.js`, and `store/useScannerStore.js`.
2. Build `UploadDropzone.jsx`: drag-and-drop JPG/PNG/PDF, file preview, TanStack Query `useMutation`, and animated pipeline status stages ("Uploading -> Running CV Checks -> OCR & AI Extraction -> Verifying Rules").
3. Build `DocumentCanvas.jsx`:
   - Loads `processedUrl` or `originalUrl` controlled by Zustand `viewMode` toggle.
   - Scales image & bounding boxes responsively on HTML5 `<canvas>`.
   - Color-codes boxes (`green` if OCR-matched, `amber` if unmatched/warning, bright blue pulse when `selectedFieldKey` matches).
   - Click on `<canvas>` box -> selects that field in Zustand!
4. Build `VerificationPanel.jsx`:
   - Verdict banner (`VERIFIED` / `NEEDS_REVIEW` / `REJECTED`) + Confidence score bar.
   - CV Telemetry strip (Sharpness score, Brightness/Glare, Auto-Deskewed badge, Stamp/Ink badge).
   - Rule-by-rule Verification Checklist (`PASS` / `WARN` / `FAIL` icons + clear explanations).
   - Editable Extracted Fields list (clicking a row highlights its box on `<canvas>`).
   - Reviewer Notes + **Approve** / **Reject** action buttons calling `PATCH /api/documents/:id/approve`.
5. Build `/history` page (`src/app/history/page.js`): search/filter by verdict and document type, click any past scan to open it on the main split-screen workspace (`/?scanId=...`).

- **Phase 5 Gate:** Upload a tilted invoice from browser UI -> see straightened document with clickable boxes, verification breakdown, edit a field, click Approve, refresh `/history`, and reload the past scan cleanly.

### Phase 6: Hardening & Roadexpress Freight Demo Prep (Target: ~2–3 Hours)

1. Test edge cases: corrupt file, oversized >10MB file, blank white page, blurry photo, invoice with altered math, expired E-Way Bill, POD without stamp.
2. Verify zero unhandled server crashes and zero OpenCV WASM memory growth across 10+ consecutive scans.
3. Write `README.md` with setup steps, architecture diagram, and API summary.
4. Prepare a 3-minute live demo flow showcasing:
   - **Tilted Phone Photo** -> Auto-deskewed via OpenCV + Verified
   - **Blurry / Missing-Stamp POD** -> Caught automatically by CV before manual review
   - **Tampered Invoice Math / Bad GSTIN** -> Caught deterministically by Verification Engine
   - **Human-in-the-Loop Audit** -> Click box on `<canvas>`, edit field, approve, view Audit Log in History.
