/**
 * Observações do projeto na tela Fast Track do ERP corporativo (tela adicional
 * `br.com.sankhya.menu.adicional.AD_PRJFASTTR`, entidade `AD_PRJFASTTR`). Sem Electron: quem
 * chama o ERP é `../../equipe/agendaDaEquipe.ts`, pela janela oculta.
 *
 * Payload do `DatasetSP.save` gravado pela GP com o mapeador-insercoes-gp em 2026-11-19
 * (`insercoes-gp-2026-11-19.json`): alteração de `OBSERVACOES` com `pk: { ID }` e `values`
 * indexado pela posição do campo em `fields`.
 */

export const ENTIDADE_FAST_TRACK = 'AD_PRJFASTTR';

/** Projeto Fast Track da FAP: `this.NUFAP` numérico, nunca texto vindo de fora. */
export function criterioDaFap(nufap: number): string {
  if (!Number.isInteger(nufap) || nufap <= 0) throw new Error(`FAP inválida: ${nufap}`);
  return `this.NUFAP = ${nufap}`;
}

/** Corpo do `DatasetSP.save` que troca `OBSERVACOES` do projeto Fast Track `id`. */
export function corpoDasObservacoes(id: number, observacoes: string): unknown {
  return {
    clientEventList: { clientEvent: [{ $: 'br.com.sankhya.actionbutton.clientconfirm' }] },
    dataSetID: '00E',
    entityName: ENTIDADE_FAST_TRACK,
    fields: ['ID', 'OBSERVACOES'],
    ignoreListenerMethods: '',
    records: [{ pk: { ID: String(id) }, values: { '1': observacoes } }],
    standAlone: false,
  };
}

/** O único `ID` entre os projetos Fast Track da FAP; zero ou mais de um é erro para o GP. */
export function idDoFastTrack(
  registros: Record<string, string>[],
  nufap: number,
): { ok: true; id: number } | { ok: false; erro: string } {
  const ids = [...new Set(registros.map((r) => Number(r['ID'])).filter((id) => id > 0))];
  if (ids.length === 1) return { ok: true, id: ids[0]! };
  if (!ids.length) return { ok: false, erro: `Nenhum projeto Fast Track com a FAP ${nufap}.` };
  return {
    ok: false,
    erro: `A FAP ${nufap} tem mais de um projeto Fast Track (IDs ${ids.join(', ')}).`,
  };
}
