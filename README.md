# Transferência de Cuidados — DIRAPS / HRGu (demonstração)

App para registrar e acompanhar o tempo de atendimento dos pacientes encaminhados pelas UBS. Substitui a planilha "Transferência de Cuidados".

> ⚠️ **Ambiente de demonstração.** Todos que têm o link podem ver e editar os mesmos dados. Use apenas dados fictícios. Antes de usar dados reais, é preciso adicionar login e restringir o acesso.

## Telas
- **Registros** (tela principal): cards de resumo do dia. **Atendimento médico pendente** e **Busca ativa** levam direto à lista filtrada. Abaixo, a lista com busca, filtros por situação e filtro por **dia** (ou **Hoje**). Pacientes admitidos sem hora de atendimento aparecem como **Pendente**; com as duas horas, aparece o tempo final da admissão ao médico. Exporta e importa planilha Excel.
- **Painel**: filtros por período, unidade receptora, origem e classificação; indicadores e gráficos; exporta PDF, imagem de cada gráfico e dados em Excel.

## Dados
- Os dados ficam num banco compartilhado (Supabase, plano gratuito, região São Paulo). As alterações aparecem em tempo real para todos.
- A carga inicial tem 17 registros fictícios da planilha, mais 2 registros com atendimento pendente.
- Tempos de 4 h ou mais entre admissão e atendimento aparecem destacados em vermelho.

## Arquivos
- `index.html`: o app inteiro (HTML/CSS/JS, sem etapa de build).
- Configuração (`DIRAPS_CONFIG`, no início do `index.html`): endereço do banco e chave pública ("publishable"). Essa chave foi feita para ficar no navegador; quem controla o acesso são as políticas do banco.
