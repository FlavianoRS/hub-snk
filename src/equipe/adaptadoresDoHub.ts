/**
 * Liga as portas do módulo Equipe do Projeto (`portas.ts`) ao que este Hub tem. É o único
 * arquivo do módulo que conhece as classes do Hub: numa versão do Hub com outra estrutura,
 * só ele muda.
 */
import type { FastifyBaseLogger, FastifyInstance } from 'fastify';
import { SmtpNaoConfiguradoError, type EnviadorDeEmail } from '../notificacoes/enviadorDeEmail.ts';
import type { RepositorioClientes } from '../repositorio/repositorioClientes.ts';
import type { Credenciais } from '../sankhya/credenciais.ts';
import type { Experience } from '../sankhya/experience.ts';
import { registrarEquipe } from './index.ts';
import { EmailNaoConfiguradoError, type EmailDaEquipe } from './portas.ts';

/**
 * Envio pelo SMTP gravado no Hub. O cronograma vai ao cliente escrito pelo GP, não é
 * notificação: sai sem o rodapé automático, como o e-mail avulso.
 */
export function emailDoHub(
  enviadorDeEmail: Pick<EnviadorDeEmail, 'enviarPeloSmtpGravado'>,
): EmailDaEquipe {
  return {
    async enviar({ assunto, texto, html, para }) {
      try {
        await enviadorDeEmail.enviarPeloSmtpGravado({
          assunto,
          texto,
          html,
          para,
          semRodape: true,
        });
      } catch (erro) {
        if (erro instanceof SmtpNaoConfiguradoError)
          throw new EmailNaoConfiguradoError(erro.message);
        throw erro;
      }
    },
  };
}

/** Registra a Equipe do Projeto neste Hub: uma chamada em `src/index.ts`. */
export function registrarEquipeNoHub(
  servidor: FastifyInstance,
  hub: {
    credenciais: Credenciais;
    experience: Experience;
    clientes: RepositorioClientes;
    enviadorDeEmail: EnviadorDeEmail;
    log: FastifyBaseLogger;
  },
): void {
  registrarEquipe(servidor, {
    ponte: hub.credenciais,
    experience: hub.experience,
    repositorio: hub.clientes,
    email: emailDoHub(hub.enviadorDeEmail),
    log: hub.log,
  });
}
