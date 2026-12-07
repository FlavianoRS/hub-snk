/**
 * Interpretação da resposta do `service.sbr` chamado na janela oculta do ERP
 * (`../janelaAgendaOculta.ts`). Sem Electron: é aqui que fica o que dá para testar.
 *
 *  - o `statusMessage` às vezes vem em base64 (latin1);
 *  - `status` 3, ou uma mensagem de sessão/não autorizado/expirado, é sessão caída: pede
 *    outro login, não é erro do serviço;
 *  - corpo vazio ou HTML é a tela de login no lugar do JSON.
 *
 * Esta pasta é ESM (`package.json` próprio) só para o `node --test` da raiz rodar os
 * testes direto do `.ts`; o build do shell compila para CommonJS como o resto. Os
 * arquivos daqui não importam uns aos outros.
 */

/** O que o `fetch` de dentro da guia devolve, antes de interpretar. */
export interface RespostaBruta {
  ok: boolean;
  /** Corpo já decodificado pelo charset da resposta. */
  texto?: string;
  http?: number;
  erro?: string;
}

export interface RespostaServico<T> {
  ok: boolean;
  corpo?: T;
  erro?: string;
  /** Sessão caída: pede login, não é erro do serviço. */
  expirou?: boolean;
}

/** `0` erro, `3` não autorizado, `4` concorrência. Os demais trazem `responseBody`. */
export const STATUS_DE_FALHA: ReadonlySet<string> = new Set(['0', '3', '4']);

export const ERRO_SESSAO_EXPIRADA = 'a sessão do Sankhya expirou — faça login de novo na guia';

/** Decodifica o `statusMessage` quando ele vem em base64; texto puro passa como está. */
export function mensagemSankhya(mensagem: unknown): string {
  const texto = typeof mensagem === 'string' ? mensagem.trim() : '';
  if (!texto) return '';
  if (/^[A-Za-z0-9+/=\s]+$/.test(texto) && texto.replace(/\s/g, '').length % 4 === 0) {
    const decodificado = Buffer.from(texto, 'base64').toString('latin1');
    // Palavra solta como "Erro" também casa com o alfabeto do base64: só aceita a
    // decodificação se ela virar texto legível.
    if (decodificado && !/[\x00-\x08\x0e-\x1f]/.test(decodificado)) return decodificado;
  }
  return texto;
}

/** `status` 3 é o "não autorizado" do `service.sbr`; o texto cobre as variações de versão. */
export function sessaoExpirada(status: unknown, mensagem: string): boolean {
  return String(status) === '3' || /sess[aã]o|n[aã]o autorizado|expir/i.test(mensagem);
}

/** Erro pronto para a tela: sessão expirada vira instrução de login; o resto, a mensagem legível. */
export function erroSankhya(status: unknown, statusMessage: unknown, padrao: string): string {
  const mensagem = mensagemSankhya(statusMessage);
  if (sessaoExpirada(status, mensagem)) return ERRO_SESSAO_EXPIRADA;
  return mensagem || padrao;
}

/** Interpreta o corpo cru: HTML é tela de login, `status` de falha vira erro legível. */
export function interpretar<T>(bruta: RespostaBruta): RespostaServico<T> {
  if (!bruta.ok) return { ok: false, erro: bruta.erro ?? 'a chamada falhou dentro da guia' };
  const texto = bruta.texto ?? '';
  if (!texto || texto.trimStart().startsWith('<')) {
    return { ok: false, expirou: true, erro: ERRO_SESSAO_EXPIRADA };
  }
  let json: { status?: unknown; statusMessage?: unknown; responseBody?: T };
  try {
    json = JSON.parse(texto) as typeof json;
  } catch {
    return { ok: false, erro: `resposta não JSON (HTTP ${bruta.http ?? '?'})` };
  }
  const status = String(json.status);
  if (STATUS_DE_FALHA.has(status)) {
    const expirou = sessaoExpirada(status, mensagemSankhya(json.statusMessage));
    return {
      ok: false,
      expirou,
      erro: erroSankhya(status, json.statusMessage, `o serviço falhou (status ${status})`),
    };
  }
  return { ok: true, corpo: (json.responseBody ?? {}) as T };
}

/** O `requestBody` de `CRUDServiceProvider.loadRecords`. */
export function corpoDoLoadRecords(entidade: string, campos: string, criterio = ''): unknown {
  const dataSet: Record<string, unknown> = {
    rootEntity: entidade,
    includePresentationFields: 'N',
    offsetPage: '0',
    entity: { fieldset: { list: campos } },
  };
  if (criterio) dataSet['criteria'] = { expression: { $: criterio } };
  return { dataSet };
}

type Campo = { $?: string } | string | undefined;

export interface CorpoDoLoadRecords {
  entities?: {
    metadata?: { fields?: { field?: { name: string } | { name: string }[] } };
    entity?: unknown;
  };
}

/**
 * `responseBody` do `loadRecords` em objetos `{CAMPO: valor}`. O Sankhya devolve `f0, f1…`
 * na ordem de `metadata.fields`, e objeto em vez de lista quando há um registro só.
 */
export function registrosDoLoadRecords(
  corpo: CorpoDoLoadRecords | undefined,
): Record<string, string>[] {
  const entidades = corpo?.entities;
  if (!entidades?.entity) return [];
  const meta = entidades.metadata?.fields?.field;
  const nomes = (Array.isArray(meta) ? meta : meta ? [meta] : []).map((campo) => campo.name);
  const registros = (
    Array.isArray(entidades.entity) ? entidades.entity : [entidades.entity]
  ) as Record<string, Campo>[];
  return registros.map((registro) => {
    const objeto: Record<string, string> = {};
    nomes.forEach((nome, indice) => {
      const campo = registro[`f${indice}`];
      objeto[nome] =
        campo && typeof campo === 'object' ? String(campo.$ ?? '') : String(campo ?? '');
    });
    return objeto;
  });
}
