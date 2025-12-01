const configStore = {
  itemcount: 0,
  sheetId: '',
  sheettitel: '',
  sheet_tab_id: 0,
  jsonpart: []
};

function resetConfig() {
  configStore.itemcount = 0;
  configStore.sheetId = '';
  configStore.sheettitel = '';
  configStore.sheet_tab_id = 0;
  configStore.jsonpart = [];
}

module.exports = {
  configStore,
  resetConfig
};
