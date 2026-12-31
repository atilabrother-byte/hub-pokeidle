const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('hub', {
  painel: (aberto) => ipcRenderer.send('painel', aberto),
  comWindows: (ligado) => ipcRenderer.send('com-windows', ligado),
  meta: (nick, nivel) => ipcRenderer.send('meta', nick, nivel),
  discord: (acao, link) => ipcRenderer.invoke('discord', acao, link),
  janelinha: (ligada) => ipcRenderer.send('janelinha', ligada),
  abrirDeck: () => ipcRenderer.send('abrir-deck'),
  marcar: (nick, item, on) => ipcRenderer.send('marcar', nick, item, on),
  notas: (texto) => ipcRenderer.send('notas', texto),
  atualizar: () => ipcRenderer.send('atualizar'),
  cofre: (acao, dado) => ipcRenderer.invoke('cofre', acao, dado),
  aoTravar: (fn) => ipcRenderer.on('cofre-travou', () => fn()),
  aoMudar: (fn) => { ipcRenderer.on('estado', (_e, estado) => fn(estado)); ipcRenderer.send('estado'); },
});
