# Muv.e: landing page

HTML, CSS e JS puros. Endereço oficial: **https://muvemarketing.com.br/**

## Publicar no cPanel
1. No Gerenciador de Arquivos, abra `public_html/` (ou a pasta raiz do domínio, se ele for um domínio adicional).
2. Envie para dentro dela, **sem uma pasta intermediária**: `index.html`, `404.html`, `politica-de-privacidade.html`, `style.css`, `script.js`, `config.js`, `robots.txt`, `sitemap.xml`, `.htaccess` e a pasta `assets/`. O `index.html` precisa ficar direto em `public_html/`; é isso que faz o site abrir em `muvemarketing.com.br`, e não em `muvemarketing.com.br/alguma-pasta`.
3. O `.htaccess` começa com ponto e fica oculto: no Gerenciador de Arquivos, em Configurações, marque "Mostrar arquivos ocultos".
4. Em SSL/TLS Status, confirme que o certificado do domínio está ativo (AutoSSL). Depois, se quiser, ligue o HSTS no `.htaccess`.
5. Não envie `_versoes/`, `seo/`, `integracoes/` nem `LEIA-ME.md`. Se forem por engano, o `.htaccess` responde 404 para eles.

O que o `.htaccess` faz: abre o `index.html` na raiz; leva `http://`, `www.`, `/index.html`, `/home` e `/inicio` para `https://muvemarketing.com.br/` com um único 301 (as UTMs são mantidas); aceita `/politica-de-privacidade` sem o `.html`; serve a `404.html` em endereços inexistentes; ativa compressão e cache longo para CSS, JS e fontes; acrescenta cabeçalhos básicos de segurança. Se o site der erro 500 logo depois do envio, a hospedagem não aceita a diretiva `Options`: apague as duas linhas `Options` do arquivo.

**A cada nova publicação**, troque a versão em `style.css?v=...` e `script.js?v=...` nos três HTML. CSS e JS ficam um ano em cache; a versão nova no endereço é o que faz o visitante receber o arquivo atualizado.

## Antes de publicar
1. Trocar todos os `{{PREENCHER_...}}` (o domínio já está preenchido): `grep -rn "PREENCHER" . --include=* --exclude=LEIA-ME.md`
2. Colocar a URL do destino dos contatos em `config.js` (`endpoint`). Para receber no Google Sheets, siga `integracoes/google-sheets/LEIA-ME.md`. Sem ela, a página publicada NÃO envia o formulário e avisa o visitante.
3. Colocar `gtmId` e/ou `metaPixelId` em `config.js`. O aviso de cookies só aparece quando há rastreamento, e o rastreamento só carrega depois do "Aceitar".
4. Trocar a foto: em `index.html`, procure `FOTO DO FARLEN`. Tire a classe `fundador__foto--provisoria`, aponte para a foto real em proporção 4:5 e ajuste `object-fit` para `cover`.
5. Revisar a política de privacidade com o jurídico.

## O que o formulário envia
POST JSON com: `id_envio`, `nome`, `whatsapp` (só dígitos), `clinica`, `especialidade`, `cidade`, `uf`, `modelo_atendimento`, `investimento_mensal`, `principal_desafio`, `enviado_em`, UTMs, `gclid`, `fbclid`, `referrer`, `pagina`.
O destino deve aceitar CORS e responder 2xx; se responder JSON com `"ok": false`, o site mostra erro ao visitante em vez de sucesso. Use `id_envio` para descartar repetições no destino. Para o Google Apps Script o envio vai como `text/plain` (o mesmo JSON), porque ele não responde à consulta prévia de CORS.

## Eventos no dataLayer
`lp_view`, `cta_click` (`cta_local`), `form_start`, `form_step`, `generate_lead` (só após resposta positiva, com `id_envio`). Se o Pixel estiver carregado, `Lead` dispara no mesmo momento com `eventID = id_envio`, pronto para deduplicar com a CAPI.

## Testar localmente
`python3 -m http.server 4799` nesta pasta. Em localhost, sem endpoint, o envio é simulado e não dispara evento de lead.

## Arquivos da marca usados
- `muve_logo_principal_quadrada.png`: imagem de compartilhamento (`og.jpg`) e origem dos logos vetoriais.
- `muve_logo_reduzida.png`: favicon e ícone do iPhone.
- `muve_logo_reduzida_quadrada.png`: lugar provisório da foto do Farlen.

## Versões anteriores
`_versoes/` guarda as versões anteriores e a comparação de fontes. Não publique essa pasta nem `.impeccable/` e `.taste-skill/`.
