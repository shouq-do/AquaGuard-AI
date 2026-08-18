# صَوْن (Saon AI) — AI Household Water Consumption Fingerprint Platform

**صَوْن (Saon AI)** is an AI-powered household water consumption fingerprinting platform. By combining multimodal vision AI, confirmed meter readings, activity logs, deterministic mathematical reconciliation, and automated anomaly detection, **صَوْن** delivers visual water fingerprints, continuous leak alerts, and personalized conservation recommendations.

---

## Core Architectural Guarantees

1. **Strict Data Classification**:
   - `MEASURED`: Physical meter readings & confirmed interval deltas ($\Delta V = V_{t_2} - V_{t_1}$).
   - `ESTIMATED`: Activity logs (duration $\times$ flow rate, event flushes).
   - `AI_INFERRED`: AI-generated vision suggestions, insights, and qualitative advice.

2. **Deterministic Computation Mandate**:
   - All consumption calculations, unit conversions ($m^3 \leftrightarrow L$), fingerprint percentages, and leak detection algorithms are implemented in **pure, strictly-typed TypeScript application code (`src/lib/engine/`)**.
   - LLMs never execute math or compute consumption numbers.

3. **Private Image Security**:
   - Meter and activity photos are stored in a private cloud bucket (S3 / Supabase Private Storage).
   - Direct public access is strictly disabled. Images are served through time-limited presigned URLs (15-min TTL) or authorized proxy endpoints.

4. **AIProvider Abstraction**:
   - All AI interactions use the `AIProvider` contract with dual implementations (`GeminiAIProvider` and `MockAIProvider`).
   - All AI responses are validated using `Zod` schemas before touching application logic.

---

## Getting Started

### 1. Prerequisites
- Node.js 18+ or 20+
- PostgreSQL database

### 2. Environment Setup
Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```

### 3. Install Dependencies
```bash
npm install
```

### 4. Database Initialization
```bash
npx prisma generate
npx prisma db push
```

### 5. Running Local Development
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## Testing & Quality Assurance
```bash
npm run test        # Execute Vitest unit tests (Calculators, Converters, Zod Schemas)
npm run typecheck   # Execute strict TypeScript type checks
npm run lint        # Run Next.js ESLint rules
```
