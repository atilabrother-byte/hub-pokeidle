const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('hub', {
  aba: (name) => ipcRenderer.send('aba', name),
  recarregar: () => ipcRenderer.send('recarregar'),
  print: () => ipcRenderer.invoke('print'),
  atualizar: () => ipcRenderer.send('atualizar'),
  aoMudar: (fn) => { ipcRenderer.on('estado', (_e, state) => fn(state)); ipcRenderer.send('estado'); },
});
