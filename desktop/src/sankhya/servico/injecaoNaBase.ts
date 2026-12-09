/**
 * Script que põe uma página por cima da guia de uma base, num iframe `srcdoc`. O `srcdoc`
 * herda a origem da página que o cria: a página injetada chama o `service.sbr` da base com a
 * sessão que o usuário abriu na guia, sem login nem cadastro.
 *
 * A página aparece como uma janela com barra própria: maximizada (padrão), em janela ou
 * minimizada num canto, para o usuário voltar à tela da base sem perder o que está aberto
 * no painel (minimizar só esconde o quadro; fechar o destrói).
 *
 * O HTML entra como literal JSON: nada dele é interpretado como código do script. Injetar
 * de novo troca a página anterior.
 */
export const ID_DA_PAGINA_INJETADA = 'hub-pagina-injetada';

export function scriptDeInjecao(html: string): string {
  return `(() => {
  const html = ${JSON.stringify(html)};
  document.getElementById(${JSON.stringify(ID_DA_PAGINA_INJETADA)})?.remove();
  const base = 'position:fixed;z-index:2147483647;background:#1e1e2e;display:flex;flex-direction:column;overflow:hidden;';
  const MODOS = {
    max: base + 'inset:0',
    janela: base + 'top:5vh;left:5vw;width:90vw;height:90vh;border:1px solid #45475a;border-radius:8px;box-shadow:0 8px 40px rgba(0,0,0,.6)',
    min: base + 'right:12px;bottom:12px;width:280px;height:30px;border:1px solid #45475a;border-radius:6px',
  };
  const caixa = document.createElement('div');
  caixa.id = ${JSON.stringify(ID_DA_PAGINA_INJETADA)};
  const barra = document.createElement('div');
  barra.style.cssText = 'flex:none;height:30px;display:flex;align-items:center;gap:6px;padding:0 6px 0 12px;'
    + 'background:#181825;color:#cdd6f4;font:600 12px sans-serif;user-select:none';
  const titulo = document.createElement('span');
  titulo.textContent = 'P\u00e1gina injetada';
  titulo.style.cssText = 'flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;cursor:pointer';
  const botao = (texto, dica) => {
    const b = document.createElement('button');
    b.textContent = texto;
    b.title = dica;
    b.style.cssText = 'width:26px;height:22px;border:0;border-radius:4px;background:#313244;color:#cdd6f4;font:13px sans-serif;cursor:pointer';
    return b;
  };
  const minimizar = botao('\u2013', 'minimizar');
  const maximizar = botao('\u25a1', 'maximizar');
  const fechar = botao('\u2715', 'fechar painel');
  fechar.style.background = '#f38ba8';
  fechar.style.color = '#1e1e2e';
  const quadro = document.createElement('iframe');
  quadro.style.cssText = 'border:0;width:100%;flex:1;min-height:0';
  quadro.srcdoc = html;
  quadro.onload = () => {
    try { titulo.textContent = quadro.contentDocument.title || titulo.textContent; } catch (e) { /* sem acesso */ }
  };
  let modo = 'max';
  let anterior = 'max';
  const aplicar = (novo) => {
    modo = novo;
    caixa.style.cssText = MODOS[novo];
    quadro.style.display = novo === 'min' ? 'none' : 'block';
    minimizar.textContent = novo === 'min' ? '\u25b2' : '\u2013';
    minimizar.title = novo === 'min' ? 'restaurar' : 'minimizar';
    maximizar.textContent = novo === 'max' ? '\u2750' : '\u25a1';
    maximizar.title = novo === 'max' ? 'restaurar tamanho' : 'maximizar';
  };
  minimizar.onclick = () => {
    if (modo === 'min') aplicar(anterior);
    else { anterior = modo; aplicar('min'); }
  };
  titulo.onclick = () => { if (modo === 'min') aplicar(anterior); };
  maximizar.onclick = () => aplicar(modo === 'max' ? 'janela' : 'max');
  fechar.onclick = () => caixa.remove();
  barra.append(titulo, minimizar, maximizar, fechar);
  caixa.append(barra, quadro);
  aplicar('max');
  document.body.append(caixa);
  return true;
})()`;
}

export interface GuiaDeBase {
  origin: string;
  titulo: string;
}

/**
 * Botões da pergunta "em qual guia?" quando há mais de uma base aberta: o título da guia,
 * com o host quando dois títulos se repetem, e "Cancelar" por último. O padrão é a guia de
 * base que esteve na tela por último.
 */
export function escolhaDeGuia(
  guias: GuiaDeBase[],
  ultima: string,
): { botoes: string[]; padrao: number; cancelar: number } {
  const repetidos = new Set(
    guias.map((g) => g.titulo).filter((t, i, todos) => todos.indexOf(t) !== i),
  );
  const botoes = guias.map((g) =>
    repetidos.has(g.titulo) ? `${g.titulo} (${new URL(g.origin).host})` : g.titulo,
  );
  return {
    botoes: [...botoes, 'Cancelar'],
    padrao: Math.max(
      0,
      guias.findIndex((g) => g.origin === ultima),
    ),
    cancelar: guias.length,
  };
}
