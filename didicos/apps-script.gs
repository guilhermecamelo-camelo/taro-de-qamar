// Cole este código em Extensões > Apps Script da planilha que vai receber os votos.
// Depois: Implantar > Nova implantação > App da Web > Executar como "Eu" > Acesso "Qualquer pessoa".
// A URL gerada vai em ENDPOINT, no dados.js.

function doPost(e) {
  var trava = LockService.getScriptLock();
  trava.waitLock(20000);
  try {
    var d = JSON.parse(e.postData.contents);
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var agora = new Date();
    var envio = agora.getTime() + "-" + d.votante;

    var votos = aba(ss, "votos", ["envio", "data", "votante", "bloco", "pergunta", "posicao", "pontos", "votado", "causo"]);
    var linhas = [];
    d.votos.forEach(function (v) {
      v.ranking.forEach(function (votado, i) {
        linhas.push([envio, agora, d.votante, v.bloco, v.pergunta, i + 1, 3 - i, votado, i === 0 ? v.causo || "" : ""]);
      });
    });
    if (linhas.length) votos.getRange(votos.getLastRow() + 1, 1, linhas.length, linhas[0].length).setValues(linhas);

    aba(ss, "extras", ["envio", "data", "votante", "palpite", "faltou"])
      .appendRow([envio, agora, d.votante, d.palpite || "", d.faltou || ""]);

    return resposta({ ok: true });
  } catch (erro) {
    return resposta({ ok: false, erro: String(erro) });
  } finally {
    trava.releaseLock();
  }
}

function aba(ss, nome, cabecalho) {
  var sh = ss.getSheetByName(nome);
  if (!sh) {
    sh = ss.insertSheet(nome);
    sh.appendRow(cabecalho);
    sh.setFrozenRows(1);
  }
  return sh;
}

function resposta(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
