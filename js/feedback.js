(function () {
  var FORM_ACTION =
    "https://docs.google.com/forms/d/e/1FAIpQLScZQuZOMxUQ7xBsWxlk7TmZ59ZDBRbbk1KJz59vuOVcgdZ2Lg/formResponse";
  var FORM_VIEW =
    "https://docs.google.com/forms/d/e/1FAIpQLScZQuZOMxUQ7xBsWxlk7TmZ59ZDBRbbk1KJz59vuOVcgdZ2Lg/viewform";
  var MESSAGE_ENTRY = "entry.1430628312";
  var PAGE_ENTRY = "entry.1068849701";

  var openButton = document.createElement("button");
  openButton.className = "feedback-open";
  openButton.type = "button";
  openButton.innerHTML =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M5 6.5h14v9.2H9.2L5 19.2V6.5z"></path>' +
    "</svg><span>Deixar sugestão</span>";

  var footer = document.querySelector(".wake-footer");
  if (!footer) return;
  footer.appendChild(openButton);

  var layer = document.createElement("div");
  layer.className = "feedback-layer";
  layer.hidden = true;
  layer.innerHTML =
    '<div class="feedback-panel" role="dialog" aria-modal="true" aria-labelledby="feedback-title">' +
    '<div class="feedback-head">' +
    '<h2 class="feedback-title" id="feedback-title">Deixar sugestão</h2>' +
    '<button class="feedback-close" type="button" aria-label="Fechar">' +
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true">' +
    '<path d="M6 6l12 12"></path><path d="M18 6L6 18"></path>' +
    "</svg></button></div>" +
    '<p class="feedback-lead">Pode ser sobre uma receita, uma dúvida ou uma ideia para o caderno.</p>' +
    '<form class="feedback-form">' +
    '<label class="feedback-label" for="feedback-text">Sua sugestão</label>' +
    '<textarea class="feedback-text" id="feedback-text" name="message" required maxlength="2000"></textarea>' +
    '<div class="feedback-actions">' +
    '<p class="feedback-status" hidden></p>' +
    '<button class="feedback-send" type="submit">Enviar</button>' +
    "</div></form></div>";
  document.body.appendChild(layer);

  var panel = layer.querySelector(".feedback-panel");
  var form = layer.querySelector(".feedback-form");
  var text = layer.querySelector(".feedback-text");
  var status = layer.querySelector(".feedback-status");
  var send = layer.querySelector(".feedback-send");
  var closeButton = layer.querySelector(".feedback-close");
  var sending = false;
  var lastFocus = null;

  function pageLabel() {
    var title = document.querySelector("h1");
    var name = title ? title.textContent.trim() : document.title;
    return name + " · " + window.location.href;
  }

  function setStatus(message, isError) {
    status.hidden = !message;
    status.textContent = "";
    if (!message) return;
    if (!isError) {
      status.textContent = message;
      return;
    }
    status.appendChild(document.createTextNode(message + " "));
    var link = document.createElement("a");
    link.className = "feedback-fallback";
    link.href = FORM_VIEW;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.textContent = "Abrir formulário";
    status.appendChild(link);
  }

  function openPanel() {
    lastFocus = document.activeElement;
    layer.hidden = false;
    document.documentElement.classList.add("feedback-open");
    setStatus("");
    send.disabled = false;
    send.textContent = "Enviar";
    text.focus();
  }

  function closePanel() {
    if (sending) return;
    layer.hidden = true;
    document.documentElement.classList.remove("feedback-open");
    if (lastFocus && typeof lastFocus.focus === "function") lastFocus.focus();
  }

  function submitFeedback(event) {
    event.preventDefault();
    var message = text.value.trim();
    if (!message || sending) {
      text.focus();
      return;
    }

    sending = true;
    send.disabled = true;
    send.textContent = "Enviando";
    setStatus("");

    var body = new URLSearchParams();
    body.set(MESSAGE_ENTRY, message);
    body.set(PAGE_ENTRY, pageLabel());
    body.set("fvv", "1");
    body.set("pageHistory", "0");

    fetch(FORM_ACTION, {
      method: "POST",
      mode: "no-cors",
      headers: { "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8" },
      body: body.toString(),
    })
      .then(function () {
        text.value = "";
        setStatus("Sugestão enviada. Obrigado.");
        send.textContent = "Enviado";
      })
      .catch(function () {
        sending = false;
        send.disabled = false;
        send.textContent = "Enviar";
        setStatus("Não foi possível enviar a sugestão.", true);
      })
      .then(function () {
        sending = false;
      });
  }

  openButton.addEventListener("click", openPanel);
  closeButton.addEventListener("click", closePanel);
  form.addEventListener("submit", submitFeedback);

  layer.addEventListener("click", function (event) {
    if (event.target === layer) closePanel();
  });

  document.addEventListener("keydown", function (event) {
    if (layer.hidden) return;
    if (event.key === "Escape") {
      event.preventDefault();
      closePanel();
      return;
    }
    if (event.key !== "Tab") return;
    var focusable = panel.querySelectorAll("button, textarea, a");
    if (!focusable.length) return;
    var first = focusable[0];
    var last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });
})();
