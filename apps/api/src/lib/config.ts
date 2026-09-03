/**
 * Configuracao que muda entre desenvolvimento local e deploy.
 *
 * Em producao o frontend (Vercel) e a API (Railway) ficam em dominios
 * diferentes, o que muda duas coisas em relacao ao ambiente local:
 * as origens permitidas no CORS e os atributos do cookie de sessao.
 */

const DEFAULT_ORIGINS = 'http://localhost:3000,http://web:3000'

/**
 * Origens autorizadas, vindas de WEB_ORIGIN (separadas por virgula).
 * Ex.: WEB_ORIGIN=https://vistto.vercel.app
 */
export const webOrigins = (process.env.WEB_ORIGIN ?? DEFAULT_ORIGINS)
  .split(',')
  .map((origin) => origin.trim().replace(/\/$/, ''))
  .filter(Boolean)

export const authBaseURL = process.env.BETTER_AUTH_URL ?? 'http://localhost:3001'

/**
 * Vercel e Railway sao sites diferentes (dominios distintos na Public Suffix
 * List), entao o cookie de sessao precisa de SameSite=None e Secure. Sem isso
 * o navegador aceita o cookie no login mas nao o envia nas requisicoes
 * seguintes: o login parece funcionar e todas as chamadas dao 401.
 *
 * Detectado pela URL da API ser https. CROSS_SITE_COOKIES permite forcar
 * o comportamento em qualquer sentido.
 */
export const useCrossSiteCookies =
  process.env.CROSS_SITE_COOKIES === 'true' ||
  (process.env.CROSS_SITE_COOKIES !== 'false' && authBaseURL.startsWith('https://'))
