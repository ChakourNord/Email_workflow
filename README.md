# Email Workflow

Backend service for creating Google Sheets and batching lead JSON payloads into them. The API is designed to work with a Codex/ChatGPT prompt that always produces JSON matching the expected lead schema.

## Prerequisites
- Node.js 18+
- Google Cloud project with the Sheets API enabled
- Service account credentials available via `GOOGLE_APPLICATION_CREDENTIALS` or application default credentials

## Installation

Install dependencies (requires internet access to the npm registry):

```bash
npm install
```

## Running the server

```bash
npm start
```

The server listens on `PORT` (default `3000`).

## API

### POST /create-sheet
Creates a new spreadsheet, names it, and returns IDs/URLs needed for subsequent calls.

Body:
```json
{
  "name": "Optional document title",
  "sheettitel": "Optional tab title"
}
```

Response fields:
- `sheet_tab`: numeric tab ID
- `sheetId`: spreadsheet ID
- `sheettitel`: tab title
- `name`: document title
- `sheetUrl`: direct URL
- `configflag`: always `true`

### POST /addsheet
Collects leads and writes them in one batch to the sheet. The first call is the configuration, the following calls send one lead each.

#### First call (configuration)
```json
{
  "items": 3,
  "sheetId": "<spreadsheetId>",
  "sheettitel": "Leads",
  "sheet_tab": 0
}
```

#### Subsequent calls (one per lead)
Each call sends exactly one lead in the required structure:
```json
{
  "company": "...",
  "contactName": "...",
  "email": "...",
  "isGoodLead": true,
  "score": 90,
  "reason": "...",
  "mailSubject": "...",
  "mailBody": "...",
  "status": "geplant",
  "sentAt": " - "
}
```

When the request counter reaches `items + 1`, the service writes all collected leads (plus the header row) to Google Sheets, applies formatting, and resets its state.

## Lead field order

The sheet uses the following fixed column order:
1. company
2. contactName
3. email
4. isGoodLead
5. score
6. reason
7. mailSubject
8. mailBody
9. status
10. sentAt
