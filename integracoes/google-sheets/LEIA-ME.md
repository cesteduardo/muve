# Leads no Google Sheets

Cada envio do formulário do site vira uma linha numa planilha do Google. Não há servidor nem mensalidade: quem recebe é um pequeno script (`Codigo.gs`) que vive dentro da própria planilha.

## Instalar (uma vez, uns 10 minutos)

1. **Crie a planilha.** Na conta Google da Muv.e, abra o Google Sheets, crie uma planilha em branco e dê um nome, por exemplo `Muv.e · Leads`.
2. **Abra o editor de script.** Na planilha: **Extensões → Apps Script**.
3. **Cole o código.** Apague tudo o que estiver no arquivo aberto (`Código.gs`) e cole o conteúdo inteiro de `Codigo.gs`, desta pasta. Clique em **Salvar** (ícone de disquete).
4. **Aviso por e-mail (opcional).** Na linha `const NOTIFICAR_EMAIL = '';`, coloque o e-mail que deve ser avisado a cada lead, entre as aspas. Salve de novo.
5. **Prepare a planilha.** Na barra de cima do editor, escolha a função `configurar` e clique em **Executar**. O Google pede autorização:
   - escolha a conta da Muv.e;
   - se aparecer "O Google não verificou este app", clique em **Avançado → Acessar Muv.e (não seguro)**. O aviso aparece para qualquer script próprio; o app é o seu;
   - clique em **Permitir**.

   Volte à planilha: a aba **Leads** aparece com o cabeçalho pronto.
6. **Publique o receptor.** No editor: **Implantar → Nova implantação**. Na engrenagem de "Selecionar tipo", escolha **App da Web** e preencha:
   - **Executar como:** Eu
   - **Quem pode acessar:** Qualquer pessoa

   Clique em **Implantar** e copie o **URL do app da Web**. Ele termina em `/exec`.
7. **Ligue o site.** Em `config.js`, cole o endereço em `endpoint`:
   ```js
   endpoint: 'https://script.google.com/macros/s/XXXXXXXX/exec',
   ```
   Publique o `config.js` atualizado no cPanel.
8. **Teste.**
   - Abra o endereço `/exec` no navegador. Deve aparecer `{"ok":true,"servico":"Muv.e · receptor de leads",...}`.
   - No site publicado, envie o formulário com dados de teste. A linha aparece na planilha em poucos segundos, com status **Novo**.

## O que chega na planilha

Data e hora de Brasília, status, nome, WhatsApp, um link que abre a conversa no WhatsApp, clínica, especialidade, cidade, UF, modelo de atendimento, investimento, desafio, as UTMs, `gclid`, `fbclid`, origem, página e o ID do envio.

- **Status** é uma lista para o acompanhamento comercial: Novo, Em contato, Reunião marcada, Qualificado, Descartado. "Novo" fica em lilás e "Qualificado" em verde; dá para filtrar pela seta do cabeçalho.
- **Envio repetido** (clique duplo, rede instável) não vira linha nova: o script reconhece o ID do envio.
- **Fórmulas** digitadas no formulário (`=`, `+`, `-`, `@` no começo) entram como texto puro e não executam nada.

## Quando precisar mudar o código

Altere o código, salve e vá em **Implantar → Gerenciar implantações**. Clique no lápis, em **Versão** escolha **Nova versão** e em **Implantar**. Assim o endereço continua o mesmo.

**Nova implantação** cria um endereço diferente. Nesse caso, troque-o no `config.js` e publique o arquivo de novo.

## Cuidados

- **O endereço é público.** Ele fica no `config.js`, que qualquer pessoa consegue ler. Por isso o script valida cada campo e o site traz uma armadilha contra robôs e um tempo mínimo de preenchimento. Se um dia aparecer spam, dá para trocar o endereço com uma nova implantação.
- **A planilha guarda dados pessoais (LGPD).** Compartilhe só com quem atende os leads. Inclua o Google (Google Sheets) entre os fornecedores na Política de Privacidade, no campo `{{PREENCHER_FERRAMENTAS_E_FORNECEDORES}}`.
- **Limites do Google:** uma conta gratuita envia até 100 e-mails de aviso por dia, o que basta com folga para formulário de leads.
