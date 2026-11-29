# Validação da entrega

## Consulta de CNPJ

- Build de produção e checagem TypeScript aprovados. `npm test`: 31 casos aprovados. `npm run test:api`: 9 casos aprovados com fonte simulada, incluindo o cabeçalho `User-Agent` enviado, sem acesso à rede.
- O proxy local retornou HTTP 200 com fonte e evidências quando exercitado com a BrasilAPI simulada.
- Antes da correção, a consulta pontual pelo proxy local retornava erro de serviço (502). Com o CNPJ de teste 00000000000191, a BrasilAPI respondia HTTP 403 ao cliente HTTP padrão do Node, com ou sem `Accept`. Na mesma máquina e na mesma rede, o `curl` recebia HTTP 200. Causa: a borda da fonte recusava a identificação padrão do Node, não o endereço de rede.
- Com autorização, foi feita uma única consulta real pelo backend local com o `User-Agent` fixo `Confere/0.2.0 (verificação de CNPJ; sem dados pessoais)`. A fonte respondeu HTTP 200. O backend devolveu HTTP 200, com status `verified`, a fonte BrasilAPI, data e 2 evidências. Teste realizado em 29/11/2026, por volta das 17h02 no horário de São Paulo. O adaptador passou a enviar esse cabeçalho fixo, sem imitar navegador. Depois da alteração, não houve nova consulta real.
- A interação no navegador e a execução em produção seguem pendentes.

## Validações anteriores

- Build de produção e checagem TypeScript executados.
- Testes automatizados: protocolos de URL, CNPJ, máscaras, campos obrigatórios, arquivo com extensão disfarçada e isolamento de resultados demonstrativos.
- Todas as rotas visitadas no navegador, incluindo resultado vazio e 404.
- Fluxo de link: erro para campo vazio, envio válido, resultado inconclusivo e alternância entre os três exemplos.
- Menu mobile: abertura e fechamento automático ao selecionar página.
- Layout inspecionado em desktop, tablet (768 px) e mobile (390 px).
- Rolagem horizontal identificada no campo oculto de upload e corrigida no CSS.
- Dependências: a instalação final informou zero vulnerabilidades.

## Verificações pendentes

- Comparação com o Figma: acesso MCP bloqueado pelo limite do plano. Implementação baseada no briefing detalhado.
- Upload e leitura de QR Code por imagem: implementação presente, mas teste interativo interrompido por expiração da sessão da ferramenta de navegador.
- Câmera: requer teste em hardware e permissão do usuário.
- Revisão visual completa de todas as telas em todos os tamanhos e reconferência visual do ajuste de upload.
- Reputação, assinatura e análise de documentos seguem demonstrativas.

O projeto não deve ser apresentado como serviço real de detecção de fraude enquanto usar os mocks.
