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
    '<svg viewBox="0 0 18 16" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M1 1.4h15.2v9.1H6.2L1 14.6V1.4z"></path>' +
    "</svg><span>Deixar sugestão</span>";

  var footer = document.querySelector(".wake-footer");
  if (!footer) return;
  var wakeControl = footer.querySelector(".wake-control");
  if (wakeControl) footer.insertBefore(openButton, wakeControl);
  else footer.appendChild(openButton);

  var layer = document.createElement("div");
  layer.className = "feedback-layer";
  layer.hidden = true;
  layer.innerHTML =
    '<div class="feedback-panel" role="dialog" aria-modal="true" tabindex="-1" aria-labelledby="feedback-title">' +
    '<div class="feedback-head">' +
    '<h2 class="feedback-title" id="feedback-title">Deixar sugestão</h2>' +
    '<button class="feedback-close" type="button" aria-label="Fechar">' +
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true">' +
    '<path d="M6 6l12 12"></path><path d="M18 6L6 18"></path>' +
    "</svg></button></div>" +
    '<p class="feedback-lead">Ajude a melhorar o site compartilhando suas ideias e sugestões.</p>' +
    '<form class="feedback-form">' +
    '<label class="visually-hidden" for="feedback-text">Sua sugestão</label>' +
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
  var isOpen = false;
  var escapeHandled = false;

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

  function isAnimated() {
    return getComputedStyle(panel).animationName !== "none";
  }

  function openPanel() {
    if (isOpen) return;
    isOpen = true;
    lastFocus = document.activeElement;
    layer.classList.remove("is-closing");
    layer.hidden = false;
    setStatus("");
    send.disabled = false;
    send.textContent = "Enviar";
    // Focusing the field while the sheet is off screen makes phones scroll to it mid-slide.
    if (isAnimated()) panel.focus({ preventScroll: true });
    else text.focus();
  }

  function closePanel() {
    if (sending || !isOpen) return;
    isOpen = false;
    layer.classList.add("is-closing");
    if (!isAnimated()) hideLayer();
    if (lastFocus && typeof lastFocus.focus === "function") lastFocus.focus({ preventScroll: true });
  }

  function hideLayer() {
    layer.hidden = true;
    layer.classList.remove("is-closing");
  }

  function onSheetAnimation(event) {
    if (event.target !== panel) return;
    if (event.animationName === "feedback-sheet-out" && !isOpen) hideLayer();
    if (event.animationName === "feedback-sheet-in" && isOpen && document.activeElement === panel) {
      text.focus({ preventScroll: true });
    }
  }

  // The recipe page closes on Escape keydown and keyup, from a capture listener on document.
  // Listening on window runs first, and one key press must be consumed through its keyup.
  function onEscape(event) {
    if (event.key !== "Escape" && event.key !== "Esc") return;
    var isKeydown = event.type === "keydown";
    if (isKeydown && !event.repeat) escapeHandled = false;
    if (!isOpen && !escapeHandled) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (!escapeHandled) closePanel();
    escapeHandled = isKeydown;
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

  panel.addEventListener("animationend", onSheetAnimation);
  panel.addEventListener("animationcancel", onSheetAnimation);
  window.addEventListener("keydown", onEscape, true);
  window.addEventListener("keyup", onEscape, true);

  document.addEventListener("keydown", function (event) {
    if (!isOpen) return;
    if (event.key !== "Tab") return;
    var focusable = panel.querySelectorAll("button, textarea, a");
    if (!focusable.length) return;
    var first = focusable[0];
    var last = focusable[focusable.length - 1];
    if (event.shiftKey && (document.activeElement === first || document.activeElement === panel)) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });
})();
