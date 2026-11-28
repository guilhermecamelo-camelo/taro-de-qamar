(function () {
  "use strict";

  var dlg = null, okBtn = null, txt = null, resolver = null, anterior = null, abertoEm = 0;

  function fechar(valor) {
    if (!resolver) return;
    var r = resolver;
    resolver = null;
    if (dlg.open) dlg.close();
    if (anterior && anterior.focus && document.contains(anterior)) anterior.focus();
    anterior = null;
    r(valor);
  }

  function criar() {
    dlg = document.createElement("dialog");
    dlg.id = "dialogo";
    dlg.className = "dialogo";
    txt = document.createElement("p");
    var acoes = document.createElement("div");
    acoes.className = "dialogo-acoes";
    var cancel = document.createElement("button");
    cancel.type = "button";
    cancel.className = "btn btn-sec";
    cancel.textContent = "Cancelar";
    okBtn = document.createElement("button");
    okBtn.type = "button";
    okBtn.className = "btn btn-magica";
    acoes.appendChild(cancel);
    acoes.appendChild(okBtn);
    dlg.appendChild(txt);
    dlg.appendChild(acoes);
    // ponytail: o segundo toque de um toque duplo cai no diálogo recém-aberto (fundo ou botão);
    // cliques nos primeiros 350 ms são ignorados. Esc continua valendo.
    function cedo() { return Date.now() - abertoEm < 350; }
    cancel.addEventListener("click", function () { if (!cedo()) fechar(false); });
    okBtn.addEventListener("click", function () { if (!cedo()) fechar(true); });
    dlg.addEventListener("click", function (e) { if (e.target === dlg && !cedo()) fechar(false); });
    // Esc: cancel e close chegam aqui; fechar() é idempotente
    dlg.addEventListener("cancel", function (e) { e.preventDefault(); fechar(false); });
    dlg.addEventListener("close", function () { fechar(false); });
    document.body.appendChild(dlg);
  }

  window.confirmar = function (texto, rotuloOk) {
    if (typeof HTMLDialogElement === "undefined" || typeof HTMLDialogElement.prototype.showModal !== "function") {
      return Promise.resolve(window.confirm(texto));
    }
    if (resolver) return Promise.resolve(false); // já aberto: protege duplo toque
    if (!dlg) criar();
    txt.textContent = texto;
    okBtn.textContent = rotuloOk || "Confirmar";
    anterior = document.activeElement;
    abertoEm = Date.now();
    return new Promise(function (resolve) {
      resolver = resolve;
      dlg.showModal();
      okBtn.focus();
    });
  };
})();
