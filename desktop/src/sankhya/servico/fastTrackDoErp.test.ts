import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { corpoDasObservacoes, criterioDaFap, idDoFastTrack } from './fastTrackDoErp.ts';

describe('fastTrackDoErp', () => {
  it('critério só aceita FAP numérica', () => {
    assert.equal(criterioDaFap(34403), 'this.NUFAP = 34403');
    assert.throws(() => criterioDaFap(Number('1 OR 1=1')));
    assert.throws(() => criterioDaFap(0));
  });

  it('save altera só OBSERVACOES, com values na posição do campo em fields', () => {
    const corpo = corpoDasObservacoes(97, 'Aguardando cliente') as {
      entityName: string;
      fields: string[];
      records: { pk: { ID: string }; values: Record<string, string> }[];
    };
    assert.equal(corpo.entityName, 'AD_PRJFASTTR');
    assert.deepEqual(corpo.records, [{ pk: { ID: '97' }, values: { '1': 'Aguardando cliente' } }]);
    assert.equal(corpo.fields[1], 'OBSERVACOES');
  });

  it('exige exatamente um projeto Fast Track na FAP', () => {
    assert.deepEqual(idDoFastTrack([{ ID: '97', NUFAP: '34403' }], 34403), { ok: true, id: 97 });
    assert.match(String((idDoFastTrack([], 1) as { erro: string }).erro), /Nenhum/);
    assert.match(
      String((idDoFastTrack([{ ID: '1' }, { ID: '2' }], 1) as { erro: string }).erro),
      /mais de um.*1, 2/,
    );
  });
});
