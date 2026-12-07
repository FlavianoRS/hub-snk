import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  corpoDoLoadRecords,
  ERRO_SESSAO_EXPIRADA,
  interpretar,
  mensagemSankhya,
  registrosDoLoadRecords,
} from './respostaSankhya.ts';

describe('mensagemSankhya', () => {
  it('decodifica base64 em latin1 e deixa texto puro como está', () => {
    const base64 = Buffer.from('Acesso negado à tabela', 'latin1').toString('base64');
    assert.equal(mensagemSankhya(base64), 'Acesso negado à tabela');
    assert.equal(mensagemSankhya('Erro'), 'Erro');
    assert.equal(mensagemSankhya(undefined), '');
  });
});

describe('interpretar', () => {
  const resposta = (texto: string) => ({ ok: true, http: 200, texto });

  it('HTML ou corpo vazio é sessão expirada', () => {
    for (const texto of ['', '  <html>login</html>']) {
      assert.deepEqual(interpretar(resposta(texto)), {
        ok: false,
        expirou: true,
        erro: ERRO_SESSAO_EXPIRADA,
      });
    }
  });

  it('status 3 é sessão expirada; status 0 é erro do serviço, legível', () => {
    assert.equal(interpretar(resposta('{"status":"3","statusMessage":"x"}')).expirou, true);
    const negado = interpretar(
      resposta(
        JSON.stringify({
          status: '0',
          statusMessage: Buffer.from('Acesso negado').toString('base64'),
        }),
      ),
    );
    assert.deepEqual(negado, { ok: false, expirou: false, erro: 'Acesso negado' });
  });

  it('status 1 devolve o responseBody; falha de transporte e JSON inválido viram erro', () => {
    assert.deepEqual(interpretar(resposta('{"status":"1","responseBody":{"a":1}}')), {
      ok: true,
      corpo: { a: 1 },
    });
    assert.equal(interpretar({ ok: false, erro: 'boom' }).erro, 'boom');
    assert.match(interpretar(resposta('{x')).erro ?? '', /não JSON/);
  });
});

describe('loadRecords', () => {
  it('monta o corpo com o critério só quando há um', () => {
    assert.deepEqual(corpoDoLoadRecords('BotaoAcao', 'A,B'), {
      dataSet: {
        rootEntity: 'BotaoAcao',
        includePresentationFields: 'N',
        offsetPage: '0',
        entity: { fieldset: { list: 'A,B' } },
      },
    });
    const comCriterio = corpoDoLoadRecords('X', 'A', 'this.A = 1') as {
      dataSet: { criteria: unknown };
    };
    assert.deepEqual(comCriterio.dataSet.criteria, { expression: { $: 'this.A = 1' } });
  });

  it('converte f0..fn na ordem dos campos, com registro único ou lista', () => {
    const metadata = { fields: { field: [{ name: 'CHAVE' }, { name: 'TEXTO' }] } };
    assert.deepEqual(
      registrosDoLoadRecords({
        entities: { metadata, entity: { f0: { $: 'A' }, f1: { $: 'x' } } },
      }),
      [{ CHAVE: 'A', TEXTO: 'x' }],
    );
    assert.deepEqual(
      registrosDoLoadRecords({
        entities: { metadata, entity: [{ f0: { $: 'A' } }, { f0: 'B', f1: {} }] },
      }),
      [
        { CHAVE: 'A', TEXTO: '' },
        { CHAVE: 'B', TEXTO: '' },
      ],
    );
    assert.deepEqual(registrosDoLoadRecords({ entities: { metadata } }), []);
  });
});
