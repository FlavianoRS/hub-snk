/**
 * Script que põe uma página por cima da guia de uma base, num iframe `srcdoc` em tela
 * cheia. O `srcdoc` herda a origem da página que o cria: a página injetada chama o
 * `service.sbr` da base com a sessão que o usuário abriu na guia, sem login nem cadastro.
 *
 * O HTML entra como literal JSON: nada dele é interpretado como código do script. Injetar
 * de novo troca a página anterior; o botão "fechar painel" a remove.
 */
export const ID_DA_PAGINA_INJETADA = 'hub-pagina-injetada';

export function scriptDeInjecao(html: string): string {
  return `(() => {
  const html = ${JSON.stringify(html)};
  document.getElementById(${JSON.stringify(ID_DA_PAGINA_INJETADA)})?.remove();
  const caixa = document.createElement('div');
  caixa.id = ${JSON.stringify(ID_DA_PAGINA_INJETADA)};
  caixa.style.cssText = 'position:fixed;inset:0;z-index:2147483647;background:#1e1e2e';
  const quadro = document.createElement('iframe');
  quadro.style.cssText = 'border:0;width:100%;height:100%';
  quadro.srcdoc = html;
  const fechar = document.createElement('button');
  fechar.textContent = '\\u2715 fechar painel';
  fechar.style.cssText = 'position:absolute;bottom:10px;right:12px;z-index:1;padding:6px 12px;border:0;'
    + 'border-radius:4px;background:#f38ba8;color:#1e1e2e;font:600 12px sans-serif;cursor:pointer';
  fechar.onclick = () => caixa.remove();
  caixa.append(quadro, fechar);
  document.body.append(caixa);
  return true;
})()`;
}
