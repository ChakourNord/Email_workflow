const { google } = require('googleapis');

const fields = [
  'company',
  'contactName',
  'email',
  'isGoodLead',
  'score',
  'reason',
  'mailSubject',
  'mailBody',
  'status',
  'sentAt'
];

function sanitizeValue(value) {
  if (Array.isArray(value)) {
    return value.join(', ');
  }

  if (typeof value === 'string') {
    const phonePattern = /^\+?[0-9][0-9\s().-]{4,}$/;
    if (phonePattern.test(value)) {
      return `'${value}`;
    }
  }

  return value;
}

function mapJsonToRow(json) {
  return fields.map((field) => {
    const value = Object.prototype.hasOwnProperty.call(json, field) ? json[field] : ' - ';
    return sanitizeValue(value);
  });
}

async function appendToSheet(sheetId, sheetTabId, range, dataArray) {
  const auth = new google.auth.GoogleAuth({
    scopes: [
      'https://www.googleapis.com/auth/spreadsheets',
      'https://www.googleapis.com/auth/drive'
    ]
  });

  const client = await auth.getClient();
  const sheets = google.sheets({ version: 'v4', auth: client });

  const rows = dataArray.map((entry, index) => {
    if (index === 0) {
      return fields;
    }
    return mapJsonToRow(entry);
  });

  await sheets.spreadsheets.values.append({
    spreadsheetId: sheetId,
    range: `${range}!A1`,
    valueInputOption: 'USER_ENTERED',
    resource: {
      values: rows
    }
  });

  const lastRow = rows.length;

  const requests = [
    {
      repeatCell: {
        range: {
          sheetId: sheetTabId,
          startRowIndex: 0,
          endRowIndex: 1,
          startColumnIndex: 0,
          endColumnIndex: fields.length
        },
        cell: {
          userEnteredFormat: {
            backgroundColor: { red: 0.9, green: 0.9, blue: 0.9 },
            textFormat: { bold: true }
          }
        },
        fields: 'userEnteredFormat(backgroundColor,textFormat)'
      }
    },
    {
      updateBorders: {
        range: {
          sheetId: sheetTabId,
          startRowIndex: 0,
          endRowIndex: lastRow,
          startColumnIndex: 0,
          endColumnIndex: fields.length
        },
        top: { style: 'SOLID', width: 1, color: { red: 0, green: 0, blue: 0 } },
        bottom: { style: 'SOLID', width: 1, color: { red: 0, green: 0, blue: 0 } },
        left: { style: 'SOLID', width: 1, color: { red: 0, green: 0, blue: 0 } },
        right: { style: 'SOLID', width: 1, color: { red: 0, green: 0, blue: 0 } },
        innerHorizontal: { style: 'SOLID', width: 1, color: { red: 0.8, green: 0.8, blue: 0.8 } },
        innerVertical: { style: 'SOLID', width: 1, color: { red: 0.8, green: 0.8, blue: 0.8 } }
      }
    },
    {
      autoResizeDimensions: {
        dimensions: {
          sheetId: sheetTabId,
          dimension: 'COLUMNS',
          startIndex: 0,
          endIndex: fields.length
        }
      }
    }
  ];

  await sheets.spreadsheets.batchUpdate({
    spreadsheetId: sheetId,
    resource: { requests }
  });
}

module.exports = {
  appendToSheet,
  fields
};
