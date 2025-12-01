const express = require('express');
const { google } = require('googleapis');
const { appendToSheet, fields } = require('./utils');
const { configStore, resetConfig } = require('./configStore');

const app = express();
const port = process.env.PORT || 3000;

let counter = 0;

app.use(express.json());

function buildAuthClient() {
  return new google.auth.GoogleAuth({
    scopes: [
      'https://www.googleapis.com/auth/spreadsheets',
      'https://www.googleapis.com/auth/drive'
    ]
  });
}

function normalizeLead(lead) {
  const normalized = {};
  const defaults = {
    isGoodLead: false,
    score: 0
  };

  fields.forEach((field) => {
    if (Object.prototype.hasOwnProperty.call(lead, field)) {
      normalized[field] = lead[field];
    } else if (Object.prototype.hasOwnProperty.call(defaults, field)) {
      normalized[field] = defaults[field];
    } else {
      normalized[field] = ' - ';
    }
  });

  return normalized;
}

app.post('/create-sheet', async (req, res) => {
  try {
    const { name = 'Akquise Sheet', sheettitel = 'Leads' } = req.body || {};
    const auth = buildAuthClient();
    const client = await auth.getClient();
    const sheets = google.sheets({ version: 'v4', auth: client });

    const createResponse = await sheets.spreadsheets.create({
      resource: {
        properties: { title: name },
        sheets: [
          {
            properties: {
              title: sheettitel
            }
          }
        ]
      }
    });

    const spreadsheetId = createResponse.data.spreadsheetId;
    const sheetTab = createResponse.data.sheets?.[0]?.properties?.sheetId ?? 0;
    const sheetUrl = createResponse.data.spreadsheetUrl;

    await sheets.spreadsheets.batchUpdate({
      spreadsheetId,
      resource: {
        requests: [
          {
            updateSheetProperties: {
              properties: {
                sheetId: sheetTab,
                title: sheettitel
              },
              fields: 'title'
            }
          }
        ]
      }
    });

    res.json({
      sheet_tab: sheetTab,
      sheetId: spreadsheetId,
      sheettitel,
      name,
      sheetUrl,
      configflag: true
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to create sheet', details: error.message });
  }
});

app.post('/addsheet', async (req, res) => {
  counter += 1;

  if (counter === 1) {
    const { items, sheetId, sheettitel, sheet_tab } = req.body || {};
    if (!items || !sheetId) {
      counter = 0;
      return res.status(400).json({ error: 'items and sheetId are required in the first request.' });
    }

    configStore.itemcount = Number(items);
    configStore.sheetId = sheetId;
    configStore.sheettitel = sheettitel || 'Leads';
    configStore.sheet_tab_id = sheet_tab ?? 0;
    configStore.jsonpart = [{}];

    return res.json({ message: 'Configuration stored', expectedRecords: configStore.itemcount });
  }

  if (!configStore.sheetId) {
    counter = 0;
    return res.status(400).json({ error: 'Configuration missing. Send configuration first.' });
  }

  const normalizedLead = normalizeLead(req.body || {});
  configStore.jsonpart.push(normalizedLead);

  if (counter === configStore.itemcount + 1) {
    try {
      await appendToSheet(configStore.sheetId, configStore.sheet_tab_id, configStore.sheettitel, configStore.jsonpart);
      resetConfig();
      counter = 0;
      return res.json({ message: 'Batch saved to sheet' });
    } catch (error) {
      resetConfig();
      counter = 0;
      return res.status(500).json({ error: 'Failed to append data to sheet', details: error.message });
    }
  }

  return res.json({ message: 'Lead stored', count: counter - 1, remaining: configStore.itemcount - (counter - 1) });
});

app.listen(port, () => {
  console.log(`Server is running on port ${port}`);
});
