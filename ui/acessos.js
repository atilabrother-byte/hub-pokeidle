// Aba Acessos. A senha so chega aqui quando ele pede para mostrar, e some quando a aba trava.
{
  const tela = $('tela-acessos');
  const FIGURA = { Copiar: 'copiar', Copiado: 'certo', Mostrar: 'olho', Ocultar: 'olho', Editar: 'lapis', 'Adicionar conta': 'mais', 'Colar meus acessos': 'colar', 'Travar agora': 'cadeado', Cancelar: 'fechar', 'Esqueci o PIN': 'falta', 'Remover conta': 'lixo' };
  const rotular = (b, texto) => b.replaceChildren(...(FIGURA[texto] ? [ac(FIGURA[texto], 16)] : []), texto);
  const botao = (texto, fazer, classe = 'link') => { const b = el('button', { type: 'button', className: classe, onclick: fazer }); rotular(b, texto); return b; };
  const COMO = { email: 'E-mail e senha', google: 'Google, sem senha', outro: 'Outro' };
  let aviso = null;

  addEventListener('aba', ({ detail }) => { if (detail === 'acessos') entrada(); else { hub.cofre('travar'); tela.replaceChildren(); } });

  async function pedir(acao, dado) {
    const r = await hub.cofre(acao, dado);
    if (r.travado) { entrada(); return null; }
    if (r.erro) { if (aviso) aviso.textContent = r.erro; return null; }
    return r;
  }

  const campo = (nome, props) => { const i = el('input', { autocomplete: 'off', spellcheck: false, ...props }); return [el('label', {}, nome, i), i]; };
  const campoPin = (nome) => campo(nome, { type: 'password', inputMode: 'numeric', maxLength: 12 });

  async function entrada() {
    const { existe } = await hub.cofre('situacao');
    if (tela.hidden) return;
    const [r1, pin] = campoPin(existe ? 'PIN' : 'Crie um PIN de 4 a 12 números'), [r2, repete] = campoPin('Repita o PIN');
    aviso = el('p', { className: 'erro', role: 'alert' });
    const forma = el('form', { className: 'forma' }, r1, ...(existe ? [] : [r2]), aviso,
      el('div', { className: 'acoes' }, el('button', { className: 'forte', textContent: existe ? 'Abrir' : 'Criar PIN' }),
        ...(existe ? [botao('Esqueci o PIN', async () => { await pedir('esqueci'); entrada(); })] : [])));
    forma.onsubmit = async (ev) => {
      ev.preventDefault();
      if (!existe && pin.value !== repete.value) { aviso.textContent = 'Os dois PINs estão diferentes.'; return; }
      const r = await pedir(existe ? 'abrir' : 'criar', pin.value);
      pin.value = repete.value = '';
      if (r) lista(r.contas); else pin.focus();
    };
    tela.replaceChildren(el('h1', {}, ic('chave', 32), 'Acessos das contas'),
      el('p', { textContent: existe ? 'Digite o PIN para ver.' : 'Ficam guardados só neste computador, criptografados. Se esquecer o PIN, será preciso apagar e digitar tudo de novo.' }), forma);
    pin.focus();
  }

  async function copiar(b, dado) {
    if (!await pedir('copiar', dado)) return;
    rotular(b, 'Copiado');
    setTimeout(() => { rotular(b, 'Copiar'); }, 1500);
  }

  function acesso(c) {
    const linha = (nome, valor, ...botoes) => el('div', { className: 'linha' }, el('span', { textContent: nome }), valor, el('div', {}, ...botoes));
    const copia = (qual) => botao('Copiar', (ev) => copiar(ev.currentTarget, { id: c.id, campo: qual }));
    const n = el('article', { className: 'acesso' }, el('header', {}, el('h3', { textContent: c.nome }),
      ...(c.criada ? [] : [el('span', { className: 'selo', textContent: 'a criar' })]),
      el('p', { textContent: c.funcao }), botao('Editar', () => editar(c))));
    n.append(linha('Entrar', el('span', { className: 'valor', textContent: COMO[c.entrar] ?? COMO.outro })));
    if (c.email) n.append(linha('E-mail', el('span', { className: 'valor', textContent: c.email }), copia('email')));
    if (c.temSenha) {
      const valor = el('span', { className: 'valor', textContent: '••••••••' });
      const ver = botao('Mostrar', async () => {
        if (ver.textContent === 'Ocultar') { valor.textContent = '••••••••'; rotular(ver, 'Mostrar'); return; }
        const r = await pedir('mostrar', c.id);
        if (r) { valor.textContent = r.senha; rotular(ver, 'Ocultar'); }
      });
      n.append(linha('Senha', valor, ver, copia('senha')));
    }
    return n;
  }

  function lista(contas) {
    aviso = el('p', { className: 'erro', role: 'alert' });
    tela.replaceChildren(el('h1', {}, ic('chave', 32), 'Acessos das contas'), el('p', { textContent: 'Trava sozinha depois de 2 minutos sem uso ou quando você volta ao jogo.' }),
      ...contas.map(acesso), aviso, el('div', { className: 'acoes' }, botao('Adicionar conta', () => editar({ criada: true, entrar: 'email' }), contas.some((c) => c.email) ? 'forte' : 'link'), botao('Colar meus acessos', colar, contas.some((c) => c.email) ? 'link' : 'forte'), botao('Travar agora', () => hub.cofre('travar'))));
  }

  function colar() {
    const texto = el('textarea', { rows: 12, spellcheck: false, autocomplete: 'off' });
    aviso = el('p', { className: 'erro', role: 'alert' });
    const forma = el('form', { className: 'forma' }, el('label', {}, 'Texto com as contas', texto), aviso,
      el('div', { className: 'acoes' }, el('button', { className: 'forte', textContent: 'Preencher' }),
        botao('Cancelar', async () => { const r = await pedir('usar'); if (r) lista(r.contas); })));
    forma.onsubmit = async (ev) => {
      ev.preventDefault();
      const r = await pedir('colar', texto.value);
      if (r) { texto.value = ''; lista(r.contas); }
    };
    tela.replaceChildren(el('h1', {}, ic('chave', 32), 'Colar meus acessos'), el('p', { textContent: 'Copie a mensagem com as contas, cole aqui com Ctrl+V e clique em Preencher. O texto não sai deste computador.' }), forma);
    texto.focus();
  }

  function editar(c) {
    const [r1, nome] = campo('Nome da conta', { value: c.nome ?? '' }), [r2, funcao] = campo('Função', { value: c.funcao ?? '', placeholder: 'principal, ouro, PvP' });
    const [r3, email] = campo('E-mail', { value: c.email ?? '' }), [r4, senha] = campo('Senha', { type: 'password', placeholder: c.temSenha ? 'deixe vazio para não mudar' : '' });
    const entrar = el('select', {}, ...Object.entries(COMO).map(([value, textContent]) => el('option', { value, textContent })));
    entrar.value = c.entrar || 'email';
    const criada = el('input', { type: 'checkbox', checked: c.criada === false });
    const ajustar = () => { r4.hidden = entrar.value === 'google'; };
    entrar.onchange = ajustar; ajustar();
    aviso = el('p', { className: 'erro', role: 'alert' });
    const voltar = async () => { const r = await pedir('usar'); if (r) lista(r.contas); };
    const tirar = botao('Remover conta', async () => {
      if (tirar.textContent !== 'Clique de novo para remover') { tirar.textContent = 'Clique de novo para remover'; return; }
      const r = await pedir('remover', c.id); if (r) lista(r.contas);
    });
    const forma = el('form', { className: 'forma' }, r1, r2, el('label', {}, 'Como entra', entrar), r3, r4,
      el('label', { className: 'marcar' }, criada, 'Ainda não criei esta conta no jogo'), aviso,
      el('div', { className: 'acoes' }, el('button', { className: 'forte', textContent: 'Salvar' }), botao('Cancelar', voltar), ...(c.id ? [tirar] : [])));
    forma.onsubmit = async (ev) => {
      ev.preventDefault();
      const r = await pedir('guardar', { id: c.id, nome: nome.value, funcao: funcao.value, entrar: entrar.value, email: email.value, senha: senha.value, criada: !criada.checked });
      if (r) lista(r.contas);
    };
    forma.oninput = () => { if (Date.now() - ultimo > 20_000) { ultimo = Date.now(); hub.cofre('usar'); } };
    tela.replaceChildren(el('h1', { textContent: c.id ? 'Editar conta' : 'Nova conta' }), forma);
    nome.focus();
  }
  let ultimo = 0;

  hub.aoTravar(() => { if (!tela.hidden) entrada(); });
}
hub.aoMudar(desenhar);
