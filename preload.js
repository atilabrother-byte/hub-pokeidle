const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('hub', {
  painel: (aberto) => ipcRenderer.send('painel', aberto),
  atualizar: () => ipcRenderer.send('atualizar'),
  aoMudar: (fn) => { ipcRenderer.on('estado', (_e, estado) => fn(estado)); ipcRenderer.send('estado'); },
});
