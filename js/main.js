(function () {
  "use strict";

  var C = window.NSP;
  var CHAVE = "nsp-lista-v1";
  var CHAVE_CONTATO = "nsp-contato-v1";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  var produtos = Object.create(null);
  $$(".item").forEach(function (li) {
    produtos[li.dataset.id] = {
      id: li.dataset.id,
      nome: $("h3", li).textContent.trim(),
      img: $("img", li).getAttribute("src")
    };
  });
  var totalProdutos = Object.keys(produtos).length;

  var lista = carregar();
  var desfazerLista = null;
  var timerToast = null;
  var assinaturaDialogo = "";
  var reduzido = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var anima = !reduzido && typeof Element.prototype.animate === "function";
  var curva = "cubic-bezier(.22,1,.36,1)";
  var heroVisivel = false;
  var digitando = false;
  var timerDigitando = null;
  var barraEl = document.querySelector(".barra-mobile");

  function carregar() {
    var limpo = {};
    try {
      var bruto = JSON.parse(localStorage.getItem(CHAVE));
      if (bruto && typeof bruto === "object") {
        Object.keys(bruto).forEach(function (id) {
          var q = parseInt(bruto[id], 10);
          if (produtos[id] && q > 0) limpo[id] = Math.min(q, 99);
        });
      }
    } catch (e) {}
    return limpo;
  }

  function salvar() {
    try { localStorage.setItem(CHAVE, JSON.stringify(lista)); } catch (e) {}
  }

  function nQueijos() {
    return Object.keys(lista).length;
  }

  function rotuloQueijos(n) {
    return n + (n === 1 ? " queijo" : " queijos");
  }

  function dominio() {
    return C.dominio.replace("https://", "").replace(/\/$/, "");
  }

  function linkWa(texto) {
    return "https://wa.me/" + C.whatsapp + "?text=" + encodeURIComponent(texto.replace(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|([\uD800-\uDBFF][\uDC00-\uDFFF])|[\uDC00-\uDFFF]/g, function (m, par) { return par || "\uFFFD"; }));
  }

  function abrirWa(texto) {
    var url = linkWa(texto);
    var w = window.open(url, "_blank");
    if (w) { try { w.opener = null; } catch (e) {} } else { window.location.href = url; }
    return url;
  }

  function linhasItens() {
    return Object.keys(lista).map(function (id) {
      return "• " + lista[id] + " × " + produtos[id].nome;
    });
  }

  $$("[data-wa]").forEach(function (a) {
    a.href = linkWa(a.dataset.msg || "Olá, NSP! Vim pelo site e gostaria de falar com a equipe.");
  });

  $$('a[target="_blank"], a[data-wa]').forEach(function (a) {
    a.target = "_blank";
    a.rel = "noopener";
    var aviso = document.createElement("span");
    aviso.className = "visualmente-oculto";
    aviso.textContent = a.hasAttribute("data-wa") ? " (abre o WhatsApp em nova aba)" : " (abre em nova aba)";
    a.appendChild(aviso);
    a.title = a.hasAttribute("data-wa") ? "Abre o WhatsApp em outra aba" : "Abre em outra aba";
  });

  var dlg = $("#lista");
  var corpoLista = $("#lista-itens");
  var camposLista = $("#lista-campos");
  var enviarLista = $("#enviar-lista");
  var avisoLista = $("#aviso-lista");
  var barraLista = $("#barra-lista");
  var barraWa = $("#barra-wa");
  var anuncio = $("#anuncio");

  function anunciar(texto) {
    anuncio.textContent = "";
    setTimeout(function () { anuncio.textContent = texto; }, 30);
  }

  function esconderToast() {
    clearTimeout(timerToast);
    $$(".toast").forEach(function (t) { t.hidden = true; });
    desfazerLista = null;
  }

  function mostrarToast(texto, anterior) {
    esconderToast();
    desfazerLista = anterior;
    var caixa = dlg.open ? $("#toast-dlg") : $("#toast");
    $("span", caixa).textContent = texto;
    caixa.hidden = false;
    timerToast = setTimeout(esconderToast, 8000);
  }

  $$("[data-desfazer]").forEach(function (b) {
    b.addEventListener("click", function () {
      if (!desfazerLista) return;
      lista = desfazerLista;
      salvar();
      esconderToast();
      pintar(true);
      anunciar("Lista restaurada.");
    });
  });

  function copiaLista() {
    return JSON.parse(JSON.stringify(lista));
  }

  function definir(id, q) {
    var antes = copiaLista();
    q = Math.max(0, Math.min(99, isNaN(q) ? 0 : q));
    if (q === 0) delete lista[id]; else lista[id] = q;
    salvar();
    pintar(id);
    if (q === 0 && antes[id]) {
      mostrarToast(produtos[id].nome + " removido da lista.", antes);
      anunciar(produtos[id].nome + " removido da lista. Há um botão para desfazer.");
    } else {
      anunciar(q + " × " + produtos[id].nome + " na lista.");
    }
  }

  function limparLista(motivo) {
    if (!nQueijos()) return;
    var antes = copiaLista();
    lista = {};
    salvar();
    pintar(true);
    mostrarToast(motivo || "Lista esvaziada.", antes);
    anunciar((motivo || "Lista esvaziada.") + " Há um botão para desfazer.");
  }

  function ic(nome) {
    return '<svg class="ic ic-l" aria-hidden="true" focusable="false"><use href="#i-' + nome + '"/></svg>';
  }

  function passoHtml(nome, q) {
    return '<div class="passo" role="group" aria-label="Quantidade de ' + nome + '">' +
      '<button type="button" data-acao="menos" aria-label="Diminuir ' + nome + '">' + ic("minus") + '</button>' +
      '<input type="number" class="qtd" min="0" max="99" inputmode="numeric" value="' + q + '" aria-label="Quantidade de ' + nome + '">' +
      '<button type="button" data-acao="mais" aria-label="Aumentar ' + nome + '">' + ic("plus") + '</button></div>';
  }

  function pintar(idAlterado) {
    $$(".item").forEach(function (li) {
      var id = li.dataset.id;
      var q = lista[id] || 0;
      var area = $(".item-acao", li);
      var nome = produtos[id].nome;
      var campo = $(".qtd", area);
      if (q === 0) {
        if (!$(".add", area)) area.innerHTML = '<button type="button" class="add" data-acao="add">Adicionar à lista</button>';
      } else if (campo) {
        campo.value = q;
      } else {
        area.innerHTML = passoHtml(nome, q) + '<span class="na-lista">Na lista</span>';
      }
    });

    var n = nQueijos();
    $$(".btn-lista").forEach(function (b) {
      b.setAttribute("aria-label", "Lista de pedido, " + rotuloQueijos(n));
    });
    $$(".contador").forEach(function (c) {
      c.textContent = n;
      if (idAlterado) {
        c.classList.remove("pulo");
        void c.offsetWidth;
        c.classList.add("pulo");
      }
    });

    var barraMudou = barraLista.hidden === (n > 0);
    if (n > 0) {
      barraLista.hidden = false;
      barraWa.hidden = true;
      $("span", barraLista).textContent = "Enviar lista (" + rotuloQueijos(n) + ")";
    } else {
      barraLista.hidden = true;
      barraWa.hidden = false;
    }
    atualizarBarra();
    if (idAlterado && barraMudou && anima) {
      (n > 0 ? barraLista : barraWa).animate([{ opacity: 0, transform: "translateY(12px)" }, { opacity: 1, transform: "none" }], { duration: 320, easing: curva });
    }

    pintarDialogo();
    pintarItensForm();
  }

  function pintarItensForm() {
    var caixa = $("#itens-form");
    var campo = $("#itens-campo");
    var linhas = linhasItens();
    campo.value = linhas.join("\n");
    if (!linhas.length) {
      caixa.innerHTML = 'Nenhum queijo na lista. <a href="#catalogo">Escolha no catálogo</a> para incluir na cotação.';
    } else {
      caixa.innerHTML = "<strong>Itens da sua lista</strong><ul>" + linhas.map(function (l) { return "<li>" + l + "</li>"; }).join("") + "</ul>";
    }
  }

  function pintarDialogo() {
    var antes = dlg.open && anima ? $$(".lista-item[data-id]", corpoLista).map(function (li) {
      return { id: li.dataset.id, caixa: li.getBoundingClientRect(), copia: li.cloneNode(true) };
    }) : [];
    renderDialogo();
    antes.forEach(deslizarItem);
  }

  function deslizarItem(velho) {
    var area = corpoLista.parentElement.getBoundingClientRect();
    var novo = $('.lista-item[data-id="' + velho.id + '"]', corpoLista);
    if (novo) {
      var d = velho.caixa.top - novo.getBoundingClientRect().top;
      if (d) novo.animate([{ transform: "translateY(" + d + "px)" }, { transform: "none" }], { duration: 300, easing: curva });
      return;
    }
    if (velho.caixa.bottom <= area.top || velho.caixa.top >= area.bottom) return;
    var c = velho.copia;
    c.style.clipPath = "inset(" + Math.max(0, area.top - velho.caixa.top) + "px 0 " + Math.max(0, velho.caixa.bottom - area.bottom) + "px 0)";
    c.removeAttribute("data-id");
    c.classList.add("fantasma");
    c.setAttribute("aria-hidden", "true");
    c.inert = true;
    c.style.left = velho.caixa.left + "px";
    c.style.top = velho.caixa.top + "px";
    c.style.width = velho.caixa.width + "px";
    dlg.appendChild(c);
    var fim = function () { c.remove(); };
    c.animate([{ transform: "none", opacity: 1 }, { transform: "translateX(110%)", opacity: 0 }], { duration: 280, easing: "ease-in", fill: "forwards" }).onfinish = fim;
  }

  function renderDialogo() {
    var ids = Object.keys(lista);
    var vazia = ids.length === 0;
    camposLista.hidden = vazia;
    enviarLista.hidden = vazia;
    $("#nota-lista").hidden = vazia;
    var assinatura = ids.join(",");
    if (!vazia && assinatura === assinaturaDialogo && $(".lista-ul", corpoLista)) {
      ids.forEach(function (id) {
        var campo = $('.lista-item[data-id="' + id + '"] .qtd', corpoLista);
        if (campo) campo.value = lista[id];
      });
      return;
    }
    assinaturaDialogo = assinatura;
    if (vazia) {
      corpoLista.innerHTML =
        '<div class="lista-vazia"><p>Sua lista está vazia. Escolha os queijos no catálogo e eles aparecem aqui.</p>' +
        '<button type="button" class="btn btn-primario" data-acao="ver-catalogo">Ver o catálogo</button></div>';
      return;
    }
    corpoLista.innerHTML = '<ul class="lista-ul">' + ids.map(function (id) {
      var p = produtos[id];
      return '<li class="lista-item" data-id="' + id + '">' +
        '<img src="' + p.img + '" alt="" width="56" height="56">' +
        '<div><strong>' + p.nome + '</strong><div class="linha">' + passoHtml(p.nome, lista[id]) +
        '<button type="button" class="remover" data-acao="remover" aria-label="Remover ' + p.nome + '">Remover</button></div></div></li>';
    }).join("") + '</ul><button type="button" class="remover limpar" data-acao="limpar">Esvaziar lista</button>';
  }

  function mensagemLista() {
    var f = $("#lista-form");
    var partes = [
      "Olá, NSP! Quero preço e prazo de entrega destes itens:",
      linhasItens().join("\n"),
      ""
    ];
    if (f.estabelecimento.value.trim()) partes.push("Estabelecimento: " + f.estabelecimento.value.trim());
    partes.push("Responsável: " + f.responsavel.value.trim());
    if (f.entrega.value.trim()) partes.push("Entrega em: " + f.entrega.value.trim());
    if (f.obs.value.trim()) partes.push("Sobre as quantidades: " + f.obs.value.trim());
    partes.push("Por favor, confirmem o peso e a embalagem de cada item.", "", "Enviado pelo site " + dominio());
    return partes.join("\n");
  }

  function telefoneValido(v) {
    var d = v.replace(/\D/g, "");
    return d.length >= 10 && d.length <= 13;
  }

  function validar(form, regras) {
    var primeiro = null;
    regras.forEach(function (r) {
      var campo = form.elements[r.nome];
      var erro = $("#" + r.erro);
      var ok = r.teste ? r.teste(campo.value) : campo.value.trim().length >= (r.min || 1);
      campo.setAttribute("aria-invalid", ok ? "false" : "true");
      erro.textContent = ok ? "" : r.msg;
      if (!ok && !primeiro) primeiro = campo;
    });
    if (primeiro) primeiro.focus();
    return !primeiro;
  }

  function irPara(seletor) {
    var alvo = $(seletor);
    alvo.setAttribute("tabindex", "-1");
    alvo.scrollIntoView();
    alvo.focus({ preventScroll: true });
  }

  function marcarInvalida(campo) {
    campo.classList.add("invalida");
    setTimeout(function () { campo.classList.remove("invalida"); }, 2000);
  }

  function tratarQtd(e) {
    var inp = e.target.closest("input.qtd");
    if (!inp) return false;
    var li = inp.closest("[data-id]");
    var id = li.dataset.id;
    var atual = lista[id] || 0;
    var bruto = inp.value.trim();
    var num = Number(bruto);
    if (bruto === "" || isNaN(num) || num < 0) {
      inp.value = atual;
      marcarInvalida(inp);
      anunciar("Quantidade inválida. Mantive " + atual + ".");
      return true;
    }
    num = Math.floor(num);
    if (num > 99) {
      num = 99;
      marcarInvalida(inp);
      anunciar("O máximo é 99 por queijo.");
    }
    if (num === atual) { inp.value = atual; return true; }
    definir(id, num);
    return true;
  }

  $(".itens").addEventListener("click", function (e) {
    var b = e.target.closest("button[data-acao]");
    if (!b) return;
    var li = b.closest(".item");
    var id = li.dataset.id;
    var q = lista[id] || 0;
    var a = b.dataset.acao;
    if (a === "add") {
      voar($(".item-foto", li));
      definir(id, 1);
      var novo = $('.item[data-id="' + id + '"] [data-acao="mais"]');
      if (novo) novo.focus();
    }
    if (a === "mais") definir(id, q + 1);
    if (a === "menos") {
      definir(id, q - 1);
      if (q - 1 <= 0) {
        var add = $('.item[data-id="' + id + '"] [data-acao="add"]');
        if (add) add.focus();
      }
    }
  });
  $(".itens").addEventListener("change", tratarQtd);

  corpoLista.addEventListener("click", function (e) {
    var b = e.target.closest("button[data-acao]");
    if (!b) return;
    var a = b.dataset.acao;
    if (a === "ver-catalogo") {
      fechar();
      irPara("#catalogo");
      return;
    }
    if (a === "limpar") {
      limparLista();
      $("#lista .fechar").focus();
      return;
    }
    var li = b.closest(".lista-item");
    var id = li.dataset.id;
    var q = lista[id] || 0;
    if (a === "mais") definir(id, q + 1);
    if (a === "menos") definir(id, q - 1);
    if (a === "remover") definir(id, 0);
    if (a === "remover" || q - 1 <= 0 && a === "menos") $("#lista .fechar").focus();
  });
  corpoLista.addEventListener("change", tratarQtd);

  function pulsar(el) {
    el.classList.remove("pulo");
    void el.offsetWidth;
    el.classList.add("pulo");
  }

  function voar(foto) {
    if (!anima) return;
    var de = foto.getBoundingClientRect();
    var alvo = $(".cabecalho .contador");
    var para = alvo.getBoundingClientRect();
    if (!de.width || !para.width) return;
    var caixa = document.createElement("div");
    caixa.className = "voo";
    caixa.setAttribute("aria-hidden", "true");
    caixa.style.left = de.left + "px";
    caixa.style.top = de.top + "px";
    caixa.style.width = de.width + "px";
    caixa.style.height = de.height + "px";
    var img = document.createElement("img");
    img.src = $("img", foto).getAttribute("src");
    img.alt = "";
    caixa.appendChild(img);
    document.body.appendChild(caixa);
    var dx = para.left + para.width / 2 - (de.left + de.width / 2);
    var dy = para.top + para.height / 2 - (de.top + de.height / 2);
    var fim = para.width / de.width;
    caixa.animate([
      { transform: "translate(0,0) scale(1)", opacity: 1 },
      { transform: "translate(" + dx * 0.35 + "px," + (dy * 0.65 - 40) + "px) scale(.55)", opacity: 1, offset: 0.5 },
      { transform: "translate(" + dx + "px," + dy + "px) scale(" + fim + ")", opacity: 0.4 }
    ], { duration: 750, easing: "cubic-bezier(.45,.05,.35,1)", fill: "forwards" }).onfinish = function () {
      caixa.remove();
      pulsar(alvo);
      pulsar($(".cabecalho .btn-lista"));
    };
  }

  function abrir() {
    avisoLista.textContent = "";
    esconderToast();
    if (typeof dlg.showModal === "function") {
      if (!dlg.open) dlg.showModal();
      document.body.style.overflow = "hidden";
      if (anima) $$(".lista-item[data-id]", corpoLista).forEach(function (li, i) {
        li.animate([{ opacity: 0, transform: "translateX(28px)" }, { opacity: 1, transform: "none" }], { duration: 360, delay: 140 + i * 60, easing: curva, fill: "backwards" });
      });
    } else {
      window.location.hash = "#catalogo";
    }
  }

  function fechar() {
    if (dlg.open) dlg.close();
  }

  var origemClique = null;
  dlg.addEventListener("close", function () {
    document.body.style.overflow = "";
    if (document.activeElement === document.body || document.activeElement === null) {
      var alvo = $(".cabecalho .btn-lista");
      if (alvo) alvo.focus();
    }
  });
  dlg.addEventListener("pointerdown", function (e) { origemClique = e.target; });
  dlg.addEventListener("click", function (e) {
    if (e.target === dlg && origemClique === dlg) fechar();
    origemClique = null;
  });
  $$("[data-abrir-lista]").forEach(function (b) { b.addEventListener("click", abrir); });
  $$("[data-fechar-lista]").forEach(function (b) { b.addEventListener("click", fechar); });

  $("#lista-form").addEventListener("submit", function (e) {
    e.preventDefault();
    var f = e.target;
    if (nQueijos() === 0) return;
    var ok = validar(f, [
      { nome: "responsavel", erro: "erro-resp", msg: "Informe o seu nome." }
    ]);
    if (!ok) return;
    var url = abrirWa(mensagemLista());
    avisoLista.innerHTML = 'Abrimos o WhatsApp com a sua lista. Se não abriu, <a href="' + url + '" target="_blank" rel="noopener">toque aqui</a>.';
  });

  var busca = $("#busca");
  var contagem = $("#contagem");
  var vazioFiltro = $("#sem-resultado");

  function normalizar(t) {
    return t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  }

  function filtrar() {
    var q = normalizar(busca.value.trim());
    var n = 0;
    $$(".item").forEach(function (li) {
      var mostra = !q || li.dataset.busca.indexOf(q) !== -1;
      li.hidden = !mostra;
      if (mostra) n++;
    });
    contagem.textContent = q ? "Mostrando " + n + " de " + totalProdutos + " queijos" : totalProdutos + " queijos";
    vazioFiltro.hidden = n !== 0;
  }

  busca.addEventListener("input", filtrar);
  busca.addEventListener("keydown", function (e) { if (e.key === "Enter") busca.blur(); });

  var formCot = $("#form-cotacao");
  var avisoCot = $("#aviso-cotacao");

  function validarCotacao() {
    return validar(formCot, [
      { nome: "nome", erro: "erro-nome", msg: "Informe o seu nome." },
      { nome: "whatsapp", erro: "erro-fone", msg: "Informe o WhatsApp com DDD, por exemplo 11 91234-5678.", teste: telefoneValido }
    ]);
  }

  function textoCotacao() {
    var f = formCot;
    var partes = [
      "Olá, NSP! Meu nome é " + f.nome.value.trim() + (f.estab.value.trim() ? ", do estabelecimento " + f.estab.value.trim() : "") + "."
    ];
    if (f.entrega.value.trim()) partes.push("Entrega em: " + f.entrega.value.trim());
    if (f.mensagem.value.trim()) partes.push(f.mensagem.value.trim());
    partes.push("Meu WhatsApp: " + f.whatsapp.value.trim(), "", "Enviado pelo site " + dominio());
    return partes.join("\n");
  }

  formCot.addEventListener("submit", function (e) {
    e.preventDefault();
    if (!validarCotacao()) return;
    if (/\.github\.io$/.test(location.hostname)) {
      var destino = linkWa(textoCotacao());
      window.open(destino, "_blank", "noopener");
      avisoCot.className = "nota sucesso";
      avisoCot.innerHTML = 'Abrimos o WhatsApp com a sua mensagem. Se não abriu, <a href="' + destino + '" target="_blank" rel="noopener">toque aqui</a>.';
      return;
    }
    var corpo = new URLSearchParams(new FormData(formCot));
    corpo.set("form-name", "cotacao");
    var botao = $('button[type="submit"]', formCot);
    botao.disabled = true;
    avisoCot.className = "nota";
    avisoCot.textContent = "Enviando...";
    fetch("/", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: corpo.toString()
    }).then(function (r) {
      if (!r.ok) throw new Error("falha");
      avisoCot.className = "nota sucesso";
      avisoCot.textContent = "Pedido de cotação enviado. A equipe responde pelo WhatsApp informado.";
      formCot.reset();
      limparLista("Lista esvaziada depois do envio.");
      pintarItensForm();
    }).catch(function () {
      var url = linkWa(textoCotacao());
      avisoCot.className = "nota falha";
      avisoCot.innerHTML = 'Não foi possível enviar agora. Seus dados continuam aqui. <a href="' + url + '" target="_blank" rel="noopener">Envie pelo WhatsApp</a>.';
    }).then(function () { botao.disabled = false; });
  });

  var pares = [["l-estab", "c-estab", "estab"], ["l-resp", "c-nome", "nome"], ["l-entrega", "c-entrega", "entrega"]];
  var contato = {};
  try {
    var salvo = JSON.parse(localStorage.getItem(CHAVE_CONTATO));
    if (salvo && typeof salvo === "object" && !Array.isArray(salvo)) contato = salvo;
  } catch (e) {}
  pares.forEach(function (p) {
    var a = document.getElementById(p[0]);
    var b = document.getElementById(p[1]);
    if (typeof contato[p[2]] === "string") { a.value = contato[p[2]]; b.value = contato[p[2]]; }
    [a, b].forEach(function (campo) {
      campo.addEventListener("input", function () {
        var outro = campo === a ? b : a;
        outro.value = campo.value;
        contato[p[2]] = campo.value;
        try { localStorage.setItem(CHAVE_CONTATO, JSON.stringify(contato)); } catch (e) {}
      });
    });
  });

  var menu = $("#btn-menu");
  var nav = $("#nav");
  function fecharMenu() {
    nav.classList.remove("aberto");
    menu.setAttribute("aria-expanded", "false");
  }
  menu.addEventListener("click", function () {
    var aberto = nav.classList.toggle("aberto");
    menu.setAttribute("aria-expanded", aberto ? "true" : "false");
  });
  $$("a", nav).forEach(function (a) { a.addEventListener("click", fecharMenu); });
  document.addEventListener("click", function (e) {
    if (nav.classList.contains("aberto") && !nav.contains(e.target) && !menu.contains(e.target)) fecharMenu();
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && nav.classList.contains("aberto")) { fecharMenu(); menu.focus(); }
  });
  document.addEventListener("input", function (e) {
    var c = e.target;
    if (!c.getAttribute || c.getAttribute("aria-invalid") !== "true") return;
    var ok = c.type === "tel" ? telefoneValido(c.value) : c.value.trim().length > 0;
    if (ok) {
      c.setAttribute("aria-invalid", "false");
      var er = document.getElementById(c.getAttribute("aria-describedby"));
      if (er) er.textContent = "";
    }
  });
  window.addEventListener("resize", function () { if (window.innerWidth >= 960) fecharMenu(); progressoPassos(); });

  var secoes = ["catalogo", "nsp", "duvidas", "contato"];
  if ("IntersectionObserver" in window) {
    var visiveis = {};
    var obs = new IntersectionObserver(function (itens) {
      itens.forEach(function (i) { visiveis[i.target.id] = i.isIntersecting; });
      var atual = null;
      secoes.forEach(function (id) { if (visiveis[id]) atual = id; });
      $$("a", nav).forEach(function (a) {
        if (a.getAttribute("href") === "#" + atual) a.setAttribute("aria-current", "true");
        else a.removeAttribute("aria-current");
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    secoes.forEach(function (id) { var el = document.getElementById(id); if (el) obs.observe(el); });
  }

  var topoBtn = $("#topo-btn");
  var cabecalho = $("#cabecalho");
  var passos = $("#passos");
  var ticking = false;
  var ultimoY = window.scrollY;
  var noContato = false;
  function verContato() {
    var chegou = $("#contato").getBoundingClientRect().top < window.innerHeight * 0.6;
    if (chegou === noContato) return;
    noContato = chegou;
    atualizarBarra();
  }
  function progressoPassos() {
    if (!passos) return;
    var itens = $$("li", passos);
    var inicio = itens[0].offsetTop;
    var trecho = itens[itens.length - 1].offsetTop - inicio;
    var r = passos.getBoundingClientRect();
    var p = reduzido ? 1 : Math.max(0, Math.min(1, (window.innerHeight * 0.75 - r.top - 22) / trecho));
    passos.style.setProperty("--trecho", trecho + "px");
    passos.style.setProperty("--p", p.toFixed(3));
    itens.forEach(function (li) {
      li.classList.toggle("feito", p > 0 && p * trecho >= li.offsetTop - inicio - 1);
    });
  }
  function aoRolar() {
    ticking = false;
    var y = window.scrollY;
    cabecalho.classList.toggle("rolado", y > 8);
    progressoPassos();
    verContato();
    if (y < 900 || y > ultimoY) topoBtn.hidden = true;
    else if (y < ultimoY) topoBtn.hidden = false;
    ultimoY = y;
  }
  window.addEventListener("scroll", function () {
    if (!ticking) { ticking = true; window.requestAnimationFrame(aoRolar); }
  }, { passive: true });
  topoBtn.addEventListener("click", function () {
    window.scrollTo({ top: 0 });
    topoBtn.hidden = true;
  });

  var trilho = $("#marquee");
  if (trilho) {
    var copia = $$(".trilha", trilho)[1].cloneNode(true);
    trilho.appendChild(copia);
    var barra = $(".marquee-barra");
    var polegar = $("span", barra);
    var posicao = 0;
    var volta = 0;
    var ultimo = 0;
    var origemX = null;
    var origemScroll = 0;
    var pausaAte = 0;
    var naTela = false;
    var tocando = false;
    var timerBarra = null;
    var medir = function () {
      var nova = $$(".trilha", trilho)[0].offsetWidth;
      if (!nova || nova === volta) return;
      volta = nova;
      posicao = volta;
      trilho.scrollLeft = volta;
    };
    var mostrarBarra = function () {
      barra.classList.add("visivel");
      clearTimeout(timerBarra);
      timerBarra = setTimeout(function () { barra.classList.remove("visivel"); }, 1400);
    };
    var mexer = function () {
      pausaAte = Date.now() + 900;
      mostrarBarra();
    };
    trilho.addEventListener("scroll", function () {
      if (!volta) return;
      var x = trilho.scrollLeft;
      var salto = x >= volta * 1.5 ? -volta : (x <= volta * 0.5 ? volta : 0);
      if (salto) {
        trilho.scrollLeft = x + salto;
        posicao += salto;
        origemScroll += salto;
      }
      polegar.style.transform = "translateX(" + (((trilho.scrollLeft % volta) / volta) * 233).toFixed(1) + "%)";
      if (Date.now() < pausaAte) mostrarBarra();
    }, { passive: true });
    trilho.addEventListener("pointerdown", function (e) {
      if (e.pointerType !== "mouse" || e.button !== 0) return;
      origemX = e.clientX;
      origemScroll = trilho.scrollLeft;
      trilho.setPointerCapture(e.pointerId);
    });
    trilho.addEventListener("pointermove", function (e) {
      if (origemX === null) return;
      var d = e.clientX - origemX;
      if (!trilho.classList.contains("arrastando") && Math.abs(d) < 4) return;
      trilho.classList.add("arrastando");
      mexer();
      trilho.scrollLeft = origemScroll - d;
    });
    var soltar = function () {
      origemX = null;
      trilho.classList.remove("arrastando");
    };
    trilho.addEventListener("pointerup", soltar);
    trilho.addEventListener("pointercancel", soltar);
    trilho.addEventListener("dragstart", function (e) { e.preventDefault(); });
    trilho.addEventListener("touchstart", function () { tocando = true; }, { passive: true });
    trilho.addEventListener("touchmove", mexer, { passive: true });
    var largar = function () { tocando = false; };
    trilho.addEventListener("touchend", largar, { passive: true });
    trilho.addEventListener("touchcancel", largar, { passive: true });
    trilho.addEventListener("wheel", mexer, { passive: true });
    trilho.addEventListener("keydown", mexer);
    window.addEventListener("resize", medir);
    window.addEventListener("load", medir);
    medir();
    if (!reduzido && "IntersectionObserver" in window) {
      var andar = function (agora) {
        if (!naTela) return;
        var dt = Math.max(0, Math.min(agora - ultimo, 50));
        ultimo = agora;
        if (tocando || origemX !== null || Date.now() < pausaAte || trilho.matches(":focus-visible")) {
          posicao = trilho.scrollLeft;
        } else {
          if (Math.abs(trilho.scrollLeft - posicao) > 2) posicao = trilho.scrollLeft;
          posicao += dt * 0.035;
          trilho.scrollLeft = posicao;
        }
        window.requestAnimationFrame(andar);
      };
      new IntersectionObserver(function (e) {
        var antes = naTela;
        naTela = e[e.length - 1].isIntersecting;
        if (naTela && !antes) {
          medir();
          ultimo = performance.now();
          window.requestAnimationFrame(andar);
        }
      }).observe(trilho);
    }
  }

  $$("[data-ano]").forEach(function (s) { s.textContent = new Date().getFullYear(); });

  filtrar();
  pintar();
  topoBtn.hidden = true;
  progressoPassos();
  verContato();
  function atualizarBarra() {
    barraEl.classList.toggle("escondida", digitando || noContato || (heroVisivel && nQueijos() === 0));
  }

  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (e) {
      heroVisivel = e[e.length - 1].intersectionRatio > 0.5;
      atualizarBarra();
    }, { threshold: [0, 0.5, 1] }).observe($("#topo"));
  }

  document.addEventListener("focusin", function (e) {
    if (!e.target.matches("input:not(.qtd), textarea") || dlg.contains(e.target)) return;
    clearTimeout(timerDigitando);
    digitando = true;
    atualizarBarra();
  });
  document.addEventListener("focusout", function () {
    if (!digitando) return;
    timerDigitando = setTimeout(function () { digitando = false; atualizarBarra(); }, 250);
  });

  if (window.visualViewport) {
    var alturaVisivel = window.visualViewport.height;
    window.visualViewport.addEventListener("resize", function () {
      var altura = window.visualViewport.height;
      var campo = document.activeElement;
      if (altura - alturaVisivel > 150) digitando = false;
      if (alturaVisivel - altura > 150 && campo.matches("input:not(.qtd), textarea") && !dlg.contains(campo)) digitando = true;
      alturaVisivel = altura;
      atualizarBarra();
    });
  }

  if (anima && "IntersectionObserver" in window) {
    var entrada = new IntersectionObserver(function (itens) {
      itens.filter(function (i) { return i.isIntersecting; }).forEach(function (i, n) {
        entrada.unobserve(i.target);
        i.target.classList.remove("espera");
        i.target.animate([{ opacity: 0, transform: "translateY(28px)" }, { opacity: 1, transform: "none" }], { duration: 520, delay: n * 90, easing: curva, fill: "backwards" });
      });
    }, { rootMargin: "0px 0px -8% 0px" });
    $$(".item").forEach(function (li) {
      li.classList.add("espera");
      entrada.observe(li);
    });
  }

  $$(".faq details").forEach(function (d) {
    var resumo = $("summary", d);
    var corrente = null;
    resumo.addEventListener("click", function (e) {
      if (!anima) return;
      e.preventDefault();
      var abrindo = !d.open || d.classList.contains("fechando");
      var de = d.offsetHeight;
      if (corrente) corrente.cancel();
      d.classList.toggle("fechando", !abrindo);
      if (abrindo) d.open = true;
      var borda = d.offsetHeight - d.clientHeight;
      var para = abrindo ? d.offsetHeight : resumo.offsetHeight + borda;
      d.classList.add("anima");
      corrente = d.animate([{ height: de + "px" }, { height: para + "px" }], { duration: 300, easing: curva });
      corrente.onfinish = function () {
        if (!abrindo) d.open = false;
        d.classList.remove("anima", "fechando");
        corrente = null;
      };
    });
  });
})();
