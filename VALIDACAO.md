# Validação da entrega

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
- Integração REST real, reputação, assinatura, consulta cadastral e análise de documentos dependem do back-end.

O projeto não deve ser apresentado como serviço real de detecção de fraude enquanto usar os mocks.
