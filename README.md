# Transferência de Cuidados — DIRAPS / HRGu (demonstração)

App para registrar e acompanhar o tempo de atendimento dos pacientes encaminhados pelas UBS. Substitui a planilha "Transferência de Cuidados".

> ⚠️ **Ambiente de demonstração.** Todos que têm o link podem ver e editar os mesmos dados. Use apenas dados fictícios. Antes de usar dados reais, é preciso adicionar login e restringir o acesso.

## Telas
- **Em andamento**: pacientes admitidos que ainda não foram atendidos, marcados como "Atendimento pendente". O botão "Registrar atendimento" grava a hora e calcula o tempo final, comparado ao tempo-alvo da classificação de risco.
- **Registros**: lista com busca e filtros. Clique numa linha para editar. Exporta CSV (abre no Excel) com as colunas da planilha, mais "TEMPO ADMISSÃO→ATENDIMENTO (min)".
- **Indicadores**: filtros por período, origem, receptora e grupo. Mostra indicadores principais e gráficos. Cada gráfico baixa como PNG. Também exporta CSV e gera relatório em PDF (pela janela de impressão, opção "Salvar como PDF").

## Dados
- Os dados ficam num banco compartilhado (Supabase, plano gratuito, região São Paulo). As alterações aparecem em tempo real para todos.
- A carga inicial tem 17 registros fictícios da planilha, mais 2 registros com atendimento pendente.
- Os tempos-alvo (padrão Manchester: Vermelho 0, Laranja 10, Amarelo 60, Verde 120 min) são editados em "Em andamento → Tempos-alvo" e valem para todos.

## Arquivos
- `index.html`, `styles.css`, `app.js`: o app (HTML/CSS/JS puro, sem etapa de build).
- `config.js`: endereço do banco e chave pública ("publishable"). Essa chave foi feita para ficar no navegador; quem controla o acesso são as políticas do banco.
