import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { ID_DA_PAGINA_INJETADA, scriptDeInjecao } from './injecaoNaBase.ts';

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
    const [quadro] = corpo[0].filhos as Record<string, unknown>[];
    assert.equal(quadro.srcdoc, html);
  });
});
