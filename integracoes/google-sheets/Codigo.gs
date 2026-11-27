/* ============================================================
   MUV.E · Receptor de leads no Google Sheets (Google Apps Script)

   Recebe o formulário do site e grava cada contato numa linha da planilha.
   Instalação passo a passo: LEIA-ME.md, nesta mesma pasta.

   O que este script faz:
   - cria a aba "Leads" com cabeçalho, filtros, larguras e a coluna de status;
   - grava cada envio com data e hora de Brasília;
   - ignora o mesmo envio repetido (o site manda um id_envio único);
   - neutraliza textos que o Sheets leria como fórmula (=, +, -, @);
   - se você quiser, avisa por e-mail a cada lead novo.
   ============================================================ */

// e-mail que recebe o aviso de lead novo; deixe '' para não enviar aviso
const NOTIFICAR_EMAIL = '';
const ABA = 'Leads';
const FUSO = 'America/Sao_Paulo';
const STATUS = ['Novo', 'Em contato', 'Reunião marcada', 'Qualificado', 'Descartado'];

// [título da coluna, campo enviado pelo site, largura em px]
const COLUNAS = [
  ['Recebido em', '_recebido', 150],
  ['Status', '_status', 130],
  ['Nome', 'nome', 190],
  ['WhatsApp', 'whatsapp', 130],
  ['Abrir conversa', '_link', 190],
  ['Clínica', 'clinica', 200],
  ['Especialidade', 'especialidade', 160],
  ['Cidade', 'cidade', 140],
  ['UF', 'uf', 50],
  ['Modelo de atendimento', 'modelo_atendimento', 170],
  ['Investimento mensal', 'investimento_mensal', 170],
  ['Principal desafio', 'principal_desafio', 240],
  ['utm_source', 'utm_source', 110],
  ['utm_medium', 'utm_medium', 110],
  ['utm_campaign', 'utm_campaign', 150],
  ['utm_term', 'utm_term', 110],
  ['utm_content', 'utm_content', 110],
  ['gclid', 'gclid', 110],
  ['fbclid', 'fbclid', 110],
  ['Origem (referrer)', 'referrer', 180],
  ['Página', 'pagina', 180],
  ['ID do envio', 'id_envio', 120],
];
const OBRIGATORIOS = ['id_envio', 'nome', 'whatsapp', 'clinica', 'especialidade', 'cidade', 'uf', 'modelo_atendimento', 'investimento_mensal', 'principal_desafio'];

/* ---------- 1) rode esta função UMA vez, pelo editor, antes de implantar ---------- */
function configurar() {
  const aba = abaLeads_();
  const n = COLUNAS.length;
  aba.getRange(1, 1, 1, n).setValues([COLUNAS.map((c) => c[0])])
    .setFontWeight('bold').setFontColor('#FFFFFF').setBackground('#0B172A').setVerticalAlignment('middle');
  aba.setRowHeight(1, 34);
  aba.setFrozenRows(1);
  aba.setFrozenColumns(3);
  COLUNAS.forEach((c, i) => aba.setColumnWidth(i + 1, c[2]));
  // WhatsApp e ID como texto: sem isso o Sheets come o zero e vira notação científica
  aba.getRange(2, colunaDe_('whatsapp'), aba.getMaxRows() - 1, 1).setNumberFormat('@');
  aba.getRange(2, colunaDe_('id_envio'), aba.getMaxRows() - 1, 1).setNumberFormat('@');
  aba.getRange(2, colunaDe_('_recebido'), aba.getMaxRows() - 1, 1).setNumberFormat('dd/MM/yyyy HH:mm');
  aba.getRange(2, colunaDe_('_status'), aba.getMaxRows() - 1, 1).setDataValidation(regraStatus_());
  if (!aba.getFilter()) aba.getRange(1, 1, aba.getMaxRows(), n).createFilter();
  // linhas novas: "Novo" em azul-claro, para a fila do dia saltar aos olhos
  const status = aba.getRange(2, colunaDe_('_status'), aba.getMaxRows() - 1, 1);
  aba.setConditionalFormatRules([
    SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo('Novo').setBackground('#F3DDFB').setFontColor('#5B0F7A').setRanges([status]).build(),
    SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo('Qualificado').setBackground('#D6F2EF').setFontColor('#0F5A54').setRanges([status]).build(),
    SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo('Descartado').setFontColor('#8A919C').setRanges([status]).build(),
  ]);
  try { SpreadsheetApp.getUi().alert('Planilha pronta. Agora implante: Implantar > Nova implantação > App da Web.'); }
  catch (err) { console.log('Planilha pronta. Agora implante: Implantar > Nova implantação > App da Web.'); }
}

/* menu "Muv.e" na planilha, para reconfigurar sem abrir o editor */
function onOpen() {
  SpreadsheetApp.getUi().createMenu('Muv.e').addItem('Configurar planilha de leads', 'configurar').addToUi();
}

/* ---------- 2) o site envia para cá ---------- */
function doPost(e) {
  let dados;
  try {
    dados = JSON.parse((e && e.postData && e.postData.contents) || '{}');
  } catch (err) {
    return resposta_({ ok: false, erro: 'corpo inválido' });
  }
  const faltando = OBRIGATORIOS.filter((k) => !String(dados[k] || '').trim());
  if (faltando.length) return resposta_({ ok: false, erro: 'campos ausentes: ' + faltando.join(', ') });
  const digitos = String(dados.whatsapp).replace(/\D/g, '');
  if (digitos.length < 10 || digitos.length > 11) return resposta_({ ok: false, erro: 'whatsapp inválido' });
  dados.whatsapp = digitos;

  // um envio por vez: dois leads simultâneos não disputam a mesma linha, e a checagem de repetido é confiável
  const trava = LockService.getScriptLock();
  if (!trava.tryLock(20000)) return resposta_({ ok: false, erro: 'ocupado, tente de novo' });
  try {
    const aba = abaLeads_();
    if (aba.getLastRow() === 0) aba.appendRow(COLUNAS.map((c) => c[0]));
    const id = limpar_(dados.id_envio, 80);
    // repetido (o visitante clicou duas vezes ou a rede reenviou): responde que deu certo e não grava de novo
    const colId = colunaDe_('id_envio');
    if (aba.getLastRow() > 1) {
      const achou = aba.getRange(2, colId, aba.getLastRow() - 1, 1).createTextFinder(id).matchEntireCell(true).findNext();
      if (achou) return resposta_({ ok: true, repetido: true });
    }
    const linha = COLUNAS.map(([, campo]) => {
      if (campo === '_recebido') return new Date();
      if (campo === '_status') return 'Novo';
      if (campo === '_link') return 'https://wa.me/55' + digitos;
      return limpar_(dados[campo], campo === 'referrer' || campo === 'pagina' ? 300 : 200);
    });
    aba.appendRow(linha);
    const n = aba.getLastRow();
    aba.getRange(n, colunaDe_('whatsapp')).setNumberFormat('@').setValue(digitos);
    aba.getRange(n, colunaDe_('_recebido')).setNumberFormat('dd/MM/yyyy HH:mm');
    aba.getRange(n, colunaDe_('_status')).setDataValidation(regraStatus_());
  } finally {
    trava.releaseLock();
  }
  if (NOTIFICAR_EMAIL) avisar_(dados);
  return resposta_({ ok: true });
}

/* ---------- abrir o endereço no navegador mostra se está no ar ---------- */
function doGet() {
  return resposta_({ ok: true, servico: 'Muv.e · receptor de leads', aba: ABA });
}

/* ---------- apoio ---------- */
function abaLeads_() {
  const planilha = SpreadsheetApp.getActiveSpreadsheet();
  planilha.setSpreadsheetTimeZone(FUSO);
  return planilha.getSheetByName(ABA) || planilha.insertSheet(ABA, 0);
}
function regraStatus_() {
  return SpreadsheetApp.newDataValidation().requireValueInList(STATUS, true).setAllowInvalid(false).build();
}
function colunaDe_(campo) {
  return COLUNAS.findIndex((c) => c[1] === campo) + 1;
}
// texto puro, curto, e nunca lido como fórmula: "=HYPERLINK(...)" enviado pelo formulário entra como texto
function limpar_(v, max) {
  let s = String(v == null ? '' : v).replace(/[\u0000-\u001F\u007F]/g, ' ').trim().slice(0, max);
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return s;
}
function resposta_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
function avisar_(d) {
  try {
    const assunto = 'Novo lead Muv.e: ' + limpar_(d.nome, 80) + ' · ' + limpar_(d.especialidade, 60) + ' (' + limpar_(d.cidade, 60) + '/' + limpar_(d.uf, 2) + ')';
    const corpo = [
      'Nome: ' + d.nome,
      'WhatsApp: https://wa.me/55' + d.whatsapp,
      'Clínica: ' + d.clinica,
      'Especialidade: ' + d.especialidade,
      'Cidade: ' + d.cidade + '/' + d.uf,
      'Modelo de atendimento: ' + d.modelo_atendimento,
      'Investimento mensal: ' + d.investimento_mensal,
      'Principal desafio: ' + d.principal_desafio,
      '',
      'Origem: ' + ([d.utm_source, d.utm_medium, d.utm_campaign].filter(Boolean).join(' / ') || 'direta'),
      'Planilha: ' + SpreadsheetApp.getActiveSpreadsheet().getUrl(),
    ].map((l) => String(l).slice(0, 400)).join('\n');
    MailApp.sendEmail(NOTIFICAR_EMAIL, assunto, corpo);
  } catch (err) {
    // o lead já está gravado; falha no aviso não pode virar erro para o visitante
    console.error('aviso por e-mail falhou: ' + err);
  }
}
