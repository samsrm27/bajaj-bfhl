# BFHL — Hierarchy Processor

> SRM Full Stack Engineering Challenge — Round 1

## Overview

A REST API and frontend that accepts an array of node strings (e.g. `A->B`), processes hierarchical relationships, detects cycles, handles duplicates/invalid entries, and returns structured insights.

## Tech Stack

- **Backend**: Node.js + Express
- **Frontend**: Vanilla HTML/CSS/JS (premium dark theme)
- **Hosting**: Vercel

## Quick Start

```bash
# Install dependencies
npm install

# Start server (localhost:3000)
npm start
```

## API

### `POST /bfhl`

**Request:**
```json
{
  "data": ["A->B", "A->C", "B->D", "X->Y", "Y->Z", "Z->X"]
}
```

**Response:** Returns `user_id`, `hierarchies` (tree structures + cycle detection), `invalid_entries`, `duplicate_edges`, and `summary`.

### `GET /bfhl`

Returns `{ "operation_code": 1 }` (health check).

## Deployment

```bash
# Deploy to Vercel
npx vercel --prod
```

## Features

- ✅ Valid edge format validation (`X->Y`, single uppercase letters)
- ✅ Self-loop detection
- ✅ Duplicate edge deduplication
- ✅ Multi-parent (diamond) resolution
- ✅ Cycle detection with DFS coloring
- ✅ Connected component discovery
- ✅ Tree depth calculation
- ✅ Summary with tiebreaker logic
- ✅ CORS enabled
- ✅ Premium glassmorphism UI with animations
# bajaj-bfhl
