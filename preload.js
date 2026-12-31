const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('hub', {
  painel: (aberto) => ipcRenderer.send('painel', aberto),
  comWindows: (ligado) => ipcRenderer.send('com-windows', ligado),
  atualizar: () => ipcRenderer.send('atualizar'),
  cofre: (acao, dado) => ipcRenderer.invoke('cofre', acao, dado),
  aoTravar: (fn) => ipcRenderer.on('cofre-travou', () => fn()),
  aoMudar: (fn) => { ipcRenderer.on('estado', (_e, estado) => fn(estado)); ipcRenderer.send('estado'); },
});
