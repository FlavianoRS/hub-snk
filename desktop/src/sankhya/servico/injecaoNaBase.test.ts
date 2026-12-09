import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { escolhaDeGuia, ID_DA_PAGINA_INJETADA, scriptDeInjecao } from './injecaoNaBase.ts';

/** DOM mínimo: o bastante para rodar o script e ver o que ele montou. */
function documentoFalso() {
  const corpo: Record<string, unknown>[] = [];
  const elemento = (tag: string) => {
    const e: Record<string, unknown> = { tag, style: {}, filhos: [] };
    e.append = (...filhos: unknown[]) => (e.filhos as unknown[]).push(...filhos);
    e.remove = () => corpo.splice(corpo.indexOf(e), 1);
    return e;
  };
  return {
    corpo,
    document: {
      createElement: elemento,
      getElementById: (id: string) => corpo.find((e) => e.id === id) ?? null,
      body: { append: (e: Record<string, unknown>) => corpo.push(e) },
    },
  };
}

describe('scriptDeInjecao', () => {
  it('põe o HTML no srcdoc como texto e troca a página injetada antes', () => {
    const html = `<script>alert("x")</script>\`\${1}\` ' </script> `;
    const { corpo, document } = documentoFalso();
    const rodar = new Function('document', `return ${scriptDeInjecao(html)};`);
    assert.equal(rodar(document), true);
    assert.equal(rodar(document), true);
    assert.equal(corpo.length, 1);
    assert.equal(corpo[0].id, ID_DA_PAGINA_INJETADA);
    const quadro = (corpo[0].filhos as Record<string, unknown>[]).find((f) => f.tag === 'iframe');
    assert.equal(quadro?.srcdoc, html);
  });

  it('minimiza sem destruir o quadro, alterna janela/maximizado e fecha', () => {
    const { corpo, document } = documentoFalso();
    new Function('document', `return ${scriptDeInjecao('<p>oi</p>')};`)(document);
    const [barra, quadro] = corpo[0].filhos as Record<string, any>[];
    const [, minimizar, maximizar, fechar] = barra.filhos as Record<string, any>[];
    const estilo = () => (corpo[0].style as Record<string, string>).cssText;
    assert.match(estilo(), /inset:0/);
    minimizar.onclick();
    assert.match(estilo(), /width:280px;height:30px/);
    assert.equal(quadro.style.display, 'none');
    assert.equal(corpo.length, 1, 'minimizar não remove a página');
    minimizar.onclick();
    assert.match(estilo(), /inset:0/);
    assert.equal(quadro.style.display, 'block');
    maximizar.onclick();
    assert.match(estilo(), /width:90vw;height:90vh/);
    minimizar.onclick();
    minimizar.onclick();
    assert.match(estilo(), /width:90vw/, 'restaurar volta ao modo de antes de minimizar');
    fechar.onclick();
    assert.equal(corpo.length, 0);
  });
});

describe('escolhaDeGuia', () => {
  it('um botão por guia, host só no título repetido, padrão na última base', () => {
    const escolha = escolhaDeGuia(
      [
        { origin: 'https://larifo.sankhyacloud.com.br', titulo: 'Larifo' },
        { origin: 'https://larifo-teste.sankhyacloud.com.br', titulo: 'Larifo' },
        { origin: 'https://abha.sankhyacloud.com.br', titulo: 'ABHA' },
      ],
      'https://abha.sankhyacloud.com.br',
    );
    assert.deepEqual(escolha, {
      botoes: [
        'Larifo (larifo.sankhyacloud.com.br)',
        'Larifo (larifo-teste.sankhyacloud.com.br)',
        'ABHA',
        'Cancelar',
      ],
      padrao: 2,
      cancelar: 3,
    });
    assert.equal(escolhaDeGuia([{ origin: 'https://a.b', titulo: 'A' }], 'outra').padrao, 0);
  });
});
