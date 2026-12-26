(function () {
  "use strict";

  var C = window.NSP;
  var CHAVE = "nsp-lista-v1";
  var CHAVE_CONTATO = "nsp-contato-v1";
  var MAXIMO = 99;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  var anima = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var curva = "cubic-bezier(.22,1,.36,1)";

  var itens = $$(".item");
  var produtos = Object.create(null);
  itens.forEach(function (li) {
    var nome = $("h3", li).textContent.trim();
    produtos[li.dataset.id] = {
      nome: nome,
      img: $("img", li).getAttribute("src"),
      busca: normalizar([nome, $(".item-desc", li).textContent, $(".item-ideal", li).lastChild.textContent.trim()].join(" "))
    };
  });
  var botaoAdicionar = $(".item-acao").innerHTML;

  function normalizar(t) {
    return t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  }

  function pulsar(el) {
    el.classList.remove("pulo");
    void el.offsetWidth;
    el.classList.add("pulo");
  }

  var lista = carregar();

  function carregar() {
    var limpo = {};
    try {
      var bruto = JSON.parse(localStorage.getItem(CHAVE));
      if (bruto && typeof bruto === "object") {
        Object.keys(bruto).forEach(function (id) {
          var q = parseInt(bruto[id], 10);
          if (produtos[id] && q > 0) limpo[id] = Math.min(q, MAXIMO);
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

  function linhasItens() {
    return Object.keys(lista).map(function (id) {
      return "• " + lista[id] + " × " + produtos[id].nome;
    });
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

  function linkNovaAba(url, rotulo) {
    return '<a href="' + url + '" target="_blank" rel="noopener">' + rotulo + "</a>";
  }

  function selo() {
    return '<img class="selo" src="assets/img/marca/queijo.svg" alt="" width="96" height="96">';
  }

  function avisar(caixa, estado, conteudo) {
    caixa.className = estado ? "nota " + estado : "nota";
    caixa.innerHTML = conteudo;
  }

  function avisarAberto(caixa, oQue, url) {
    avisar(caixa, "sucesso", selo() + "Abrimos o WhatsApp com a sua " + oQue + ".<br>Se não abriu, " + linkNovaAba(url, "toque aqui") + ".");
  }

  $$('a[target="_blank"], a[data-wa]').forEach(function (a) {
    var zap = a.hasAttribute("data-wa");
    a.target = "_blank";
    a.rel = "noopener";
    var aviso = document.createElement("span");
    aviso.className = "visualmente-oculto";
    aviso.textContent = zap ? " (abre o WhatsApp em nova aba)" : " (abre em nova aba)";
    a.appendChild(aviso);
    a.title = zap ? "Abre o WhatsApp em outra aba" : "Abre em outra aba";
  });

  var dlg = $("#lista");
  var corpoLista = $("#lista-itens");
  var camposLista = $("#lista-campos");
  var enviarLista = $("#enviar-lista");
  var avisoLista = $("#aviso-lista");
  var barraLista = $("#barra-lista");
  var barraWa = $("#barra-wa");
  var botaoCabecalho = $(".cabecalho .btn-lista");
  var contadorCabecalho = $(".cabecalho .contador");
  var anuncio = $("#anuncio");

  function anunciar(texto) {
    anuncio.textContent = "";
    setTimeout(function () { anuncio.textContent = texto; }, 30);
  }

  var desfazerLista = null;
  var timerToast = null;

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
    var nome = produtos[id].nome;
    q = Math.max(0, Math.min(MAXIMO, q));
    if (q === 0) delete lista[id]; else lista[id] = q;
    salvar();
    pintar(true);
    if (q === 0 && antes[id]) {
      mostrarToast(nome + " removido da lista.", antes);
      anunciar(nome + " removido da lista. Há um botão para desfazer.");
    } else {
      anunciar(q + " × " + nome + " na lista.");
    }
  }

  function limparLista(motivo) {
    if (!nQueijos()) return;
    var antes = copiaLista();
    lista = {};
    salvar();
    pintar(true);
    mostrarToast(motivo, antes);
    anunciar(motivo + " Há um botão para desfazer.");
  }

  var ACOES = {
    add: function () { return 1; },
    mais: function (q) { return q + 1; },
    menos: function (q) { return q - 1; },
    remover: function () { return 0; }
  };

  function aplicar(acao, id) {
    var q = ACOES[acao](lista[id] || 0);
    definir(id, q);
    return q > 0;
  }

  function ic(nome) {
    return '<svg class="ic ic-l" aria-hidden="true" focusable="false"><use href="#i-' + nome + '"/></svg>';
  }

  function passoHtml(nome, q) {
    return '<div class="passo" role="group" aria-label="Quantidade de ' + nome + '">' +
      '<button type="button" data-acao="menos" aria-label="Diminuir ' + nome + '">' + ic("minus") + '</button>' +
      '<input type="number" class="qtd" min="0" max="' + MAXIMO + '" inputmode="numeric" value="' + q + '" aria-label="Quantidade de ' + nome + '">' +
      '<button type="button" data-acao="mais" aria-label="Aumentar ' + nome + '">' + ic("plus") + '</button></div>';
  }

  function pintar(mudou) {
    itens.forEach(function (li) {
      var id = li.dataset.id;
      var q = lista[id] || 0;
      var area = $(".item-acao", li);
      var campo = $(".qtd", area);
      if (q === 0) {
        if (!$(".add", area)) area.innerHTML = botaoAdicionar;
      } else if (campo) {
        campo.value = q;
      } else {
        area.innerHTML = passoHtml(produtos[id].nome, q) + '<span class="na-lista">Na lista</span>';
      }
    });

    var n = nQueijos();
    botaoCabecalho.setAttribute("aria-label", "Lista de pedido, " + rotuloQueijos(n));
    contadorCabecalho.textContent = n;
    if (mudou) pulsar(contadorCabecalho);

    var barraMudou = barraLista.hidden === (n > 0);
    barraLista.hidden = n === 0;
    barraWa.hidden = n > 0;
    if (n > 0) $("span", barraLista).textContent = "Enviar lista (" + rotuloQueijos(n) + ")";
    atualizarBarra();
    if (mudou && barraMudou && anima) {
      (n > 0 ? barraLista : barraWa).animate([{ opacity: 0, transform: "translateY(12px)" }, { opacity: 1, transform: "none" }], { duration: 320, easing: curva });
    }

    pintarDialogo();
    $("#itens-campo").value = linhasItens().join("\n");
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
    c.animate([{ transform: "none", opacity: 1 }, { transform: "translateX(110%)", opacity: 0 }], { duration: 280, easing: "ease-in", fill: "forwards" }).onfinish = function () { c.remove(); };
  }

  var assinaturaDialogo = "";

  function renderDialogo() {
    var ids = Object.keys(lista);
    var vazia = ids.length === 0;
    camposLista.hidden = vazia;
    enviarLista.hidden = vazia;
    $("#nota-lista").hidden = vazia;
    var assinatura = ids.join(",");
    if (!vazia && assinatura === assinaturaDialogo) {
      ids.forEach(function (id) {
        $('.lista-item[data-id="' + id + '"] .qtd', corpoLista).value = lista[id];
      });
      return;
    }
    assinaturaDialogo = assinatura;
    if (vazia) {
      corpoLista.innerHTML =
        '<div class="lista-vazia">' + selo() + '<p>Sua lista está vazia. Escolha os queijos no catálogo e eles aparecem aqui.</p>' +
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

  function marcarInvalida(campo) {
    campo.classList.add("invalida");
    setTimeout(function () { campo.classList.remove("invalida"); }, 2000);
  }

  function tratarQtd(e) {
    var inp = e.target.closest("input.qtd");
    if (!inp) return;
    var id = inp.closest("[data-id]").dataset.id;
    var atual = lista[id] || 0;
    var bruto = inp.value.trim();
    var num = Number(bruto);
    if (bruto === "" || isNaN(num) || num < 0) {
      inp.value = atual;
      marcarInvalida(inp);
      anunciar("Quantidade inválida. Mantive " + atual + ".");
      return;
    }
    num = Math.floor(num);
    if (num > MAXIMO) {
      num = MAXIMO;
      marcarInvalida(inp);
      anunciar("O máximo é " + MAXIMO + " por queijo.");
    }
    if (num === atual) inp.value = atual;
    else definir(id, num);
  }

  $(".itens").addEventListener("click", function (e) {
    var b = e.target.closest("button[data-acao]");
    if (!b) return;
    var li = b.closest(".item");
    var acao = b.dataset.acao;
    if (acao === "add") voar($(".item-foto", li));
    var fica = aplicar(acao, li.dataset.id);
    var foco = acao === "add" ? "mais" : fica ? null : "add";
    if (foco) $('[data-acao="' + foco + '"]', li).focus();
  });
  $(".itens").addEventListener("change", tratarQtd);

  corpoLista.addEventListener("click", function (e) {
    var b = e.target.closest("button[data-acao]");
    if (!b) return;
    var acao = b.dataset.acao;
    if (acao === "ver-catalogo") {
      fechar();
      irPara("#catalogo");
      return;
    }
    if (acao === "limpar") limparLista("Lista esvaziada.");
    else if (aplicar(acao, b.closest(".lista-item").dataset.id)) return;
    $("#lista .fechar").focus();
  });
  corpoLista.addEventListener("change", tratarQtd);

  function irPara(seletor) {
    var alvo = $(seletor);
    alvo.setAttribute("tabindex", "-1");
    alvo.scrollIntoView();
    alvo.focus({ preventScroll: true });
  }

  function voar(foto) {
    if (!anima) return;
    var de = foto.getBoundingClientRect();
    var para = contadorCabecalho.getBoundingClientRect();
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
      pulsar(contadorCabecalho);
      pulsar(botaoCabecalho);
    };
  }

  function abrir() {
    avisoLista.textContent = "";
    esconderToast();
    if (!dlg.open) dlg.showModal();
    document.body.style.overflow = "hidden";
    if (anima) $$(".lista-item[data-id]", corpoLista).forEach(function (li, i) {
      li.animate([{ opacity: 0, transform: "translateX(28px)" }, { opacity: 1, transform: "none" }], { duration: 360, delay: 140 + i * 60, easing: curva, fill: "backwards" });
    });
  }

  function fechar() {
    if (dlg.open) dlg.close();
  }

  var origemClique = null;
  dlg.addEventListener("close", function () {
    document.body.style.overflow = "";
    if (document.activeElement === document.body || document.activeElement === null) botaoCabecalho.focus();
  });
  dlg.addEventListener("pointerdown", function (e) { origemClique = e.target; });
  dlg.addEventListener("click", function (e) {
    if (e.target === dlg && origemClique === dlg) fechar();
    origemClique = null;
  });
  $$("[data-abrir-lista]").forEach(function (b) { b.addEventListener("click", abrir); });
  $$("[data-fechar-lista]").forEach(function (b) { b.addEventListener("click", fechar); });

  function telefoneValido(v) {
    var d = v.replace(/\D/g, "");
    return d.length >= 10 && d.length <= 13;
  }

  function formatarTelefone(v) {
    var d = v.replace(/\D/g, "");
    if (d.length > 11 && d.indexOf("55") === 0) d = d.slice(2);
    if (d.length < 10 || d.length > 11) return v;
    return "(" + d.slice(0, 2) + ") " + d.slice(2, d.length - 4) + "-" + d.slice(-4);
  }

  function preenchido(v) {
    return v.trim().length > 0;
  }

  var NOME = { teste: preenchido, msg: "Informe o seu nome." };
  var REGRAS = {
    "c-nome": NOME,
    "c-fone": { teste: telefoneValido, msg: "Informe o WhatsApp com DDD, por exemplo 11 91234-5678." },
    "l-resp": NOME
  };

  function marcar(campo, ok) {
    campo.setAttribute("aria-invalid", ok ? "false" : "true");
    document.getElementById(campo.getAttribute("aria-describedby")).textContent = ok ? "" : REGRAS[campo.id].msg;
  }

  function validar(form) {
    var primeiro = null;
    $$("input", form).filter(function (c) { return REGRAS[c.id]; }).forEach(function (campo) {
      var ok = REGRAS[campo.id].teste(campo.value);
      marcar(campo, ok);
      if (!ok && !primeiro) primeiro = campo;
    });
    if (primeiro) primeiro.focus();
    return !primeiro;
  }

  document.addEventListener("input", function (e) {
    var c = e.target;
    if (REGRAS[c.id] && c.getAttribute("aria-invalid") === "true" && REGRAS[c.id].teste(c.value)) marcar(c, true);
  });

  var campoFone = $("#c-fone");
  campoFone.addEventListener("blur", function () {
    if (!preenchido(campoFone.value)) return;
    var ok = telefoneValido(campoFone.value);
    if (ok) campoFone.value = formatarTelefone(campoFone.value);
    marcar(campoFone, ok);
  });

  var contato = {};
  try {
    var salvo = JSON.parse(localStorage.getItem(CHAVE_CONTATO));
    if (salvo && typeof salvo === "object" && !Array.isArray(salvo)) contato = salvo;
  } catch (e) {}
  $$("[data-contato]").forEach(function (campo) {
    var chave = campo.dataset.contato;
    if (typeof contato[chave] === "string") campo.value = contato[chave];
    campo.addEventListener("input", function () {
      $$('[data-contato="' + chave + '"]').forEach(function (outro) { if (outro !== campo) outro.value = campo.value; });
      contato[chave] = campo.value;
      try { localStorage.setItem(CHAVE_CONTATO, JSON.stringify(contato)); } catch (e) {}
    });
  });

  function assinatura() {
    return "Enviado pelo site " + C.dominio.replace("https://", "").replace(/\/$/, "");
  }

  function valor(form, nome) {
    return form.elements[nome].value.trim();
  }

  function linha(rotulo, texto) {
    return texto ? [rotulo + texto] : [];
  }

  function mensagemLista(f) {
    return ["Olá, NSP! Quero preço e prazo de entrega destes itens:", linhasItens().join("\n"), ""].concat(
      linha("Estabelecimento: ", valor(f, "estabelecimento")),
      "Responsável: " + valor(f, "responsavel"),
      linha("Entrega em: ", valor(f, "entrega")),
      linha("Sobre as quantidades: ", valor(f, "obs")),
      "Por favor, confirmem o peso e a embalagem de cada item.", "", assinatura()
    ).join("\n");
  }

  function textoCotacao(f) {
    var estab = valor(f, "estab");
    return ["Olá, NSP! Meu nome é " + valor(f, "nome") + (estab ? ", do estabelecimento " + estab : "") + "."].concat(
      linha("Entrega em: ", valor(f, "entrega")),
      linha("", valor(f, "mensagem")),
      "Meu WhatsApp: " + valor(f, "whatsapp"), "", assinatura()
    ).join("\n");
  }

  $("#lista-form").addEventListener("submit", function (e) {
    e.preventDefault();
    if (nQueijos() === 0 || !validar(e.target)) return;
    avisarAberto(avisoLista, "lista", abrirWa(mensagemLista(e.target)));
  });

  var formCot = $("#form-cotacao");
  var avisoCot = $("#aviso-cotacao");

  formCot.addEventListener("submit", function (e) {
    e.preventDefault();
    if (!validar(formCot)) return;
    if (/\.github\.io$/.test(location.hostname)) {
      avisarAberto(avisoCot, "mensagem", abrirWa(textoCotacao(formCot)));
      return;
    }
    var corpo = new URLSearchParams(new FormData(formCot));
    var botao = $('button[type="submit"]', formCot);
    botao.disabled = true;
    avisar(avisoCot, "", "Enviando...");
    fetch("/", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: corpo.toString()
    }).then(function (r) {
      if (!r.ok) throw new Error("falha");
      avisar(avisoCot, "sucesso", selo() + "Pedido de cotação enviado.<br>A equipe responde pelo WhatsApp informado.");
      formCot.reset();
      limparLista("Lista esvaziada depois do envio.");
    }).catch(function () {
      avisar(avisoCot, "falha", "Não foi possível enviar agora. Seus dados continuam aqui. " + linkNovaAba(linkWa(textoCotacao(formCot)), "Envie pelo WhatsApp") + ".");
    }).then(function () { botao.disabled = false; });
  });

  var busca = $("#busca");
  var contagem = $("#contagem");
  var vazioFiltro = $("#sem-resultado");

  function filtrar() {
    var q = normalizar(busca.value.trim());
    var n = 0;
    itens.forEach(function (li) {
      var mostra = !q || produtos[li.dataset.id].busca.indexOf(q) !== -1;
      li.hidden = !mostra;
      if (mostra) n++;
    });
    contagem.textContent = q ? "Mostrando " + n + " de " + rotuloQueijos(itens.length) : rotuloQueijos(itens.length);
    vazioFiltro.hidden = n !== 0;
  }

  busca.addEventListener("input", filtrar);
  busca.addEventListener("keydown", function (e) { if (e.key === "Enter") busca.blur(); });

  var menu = $("#btn-menu");
  var nav = $("#nav");
  var linksMenu = $$("a", nav);
  function fecharMenu() {
    nav.classList.remove("aberto");
    menu.setAttribute("aria-expanded", "false");
  }
  menu.addEventListener("click", function () {
    var aberto = nav.classList.toggle("aberto");
    menu.setAttribute("aria-expanded", aberto ? "true" : "false");
  });
  linksMenu.forEach(function (a) { a.addEventListener("click", fecharMenu); });
  document.addEventListener("click", function (e) {
    if (nav.classList.contains("aberto") && !nav.contains(e.target) && !menu.contains(e.target)) fecharMenu();
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && nav.classList.contains("aberto")) { fecharMenu(); menu.focus(); }
  });
  window.addEventListener("resize", function () { if (!menu.offsetParent) fecharMenu(); progressoPassos(); });

  var secoes = linksMenu.map(function (a) { return $(a.getAttribute("href")); });
  var visiveis = {};
  var observarSecoes = new IntersectionObserver(function (entradas) {
    entradas.forEach(function (i) { visiveis[i.target.id] = i.isIntersecting; });
    var atual = null;
    secoes.forEach(function (s) { if (visiveis[s.id]) atual = s.id; });
    linksMenu.forEach(function (a) {
      if (a.getAttribute("href") === "#" + atual) a.setAttribute("aria-current", "true");
      else a.removeAttribute("aria-current");
    });
  }, { rootMargin: "-45% 0px -50% 0px" });
  secoes.forEach(function (s) { observarSecoes.observe(s); });

  var barra = $(".barra-mobile");
  var topo = $("#topo");
  var secaoContato = $("#contato");
  var heroVisivel = false;
  var noContato = false;
  var digitando = false;
  var timerDigitando = null;

  function atualizarBarra() {
    barra.classList.toggle("escondida", digitando || noContato || (heroVisivel && nQueijos() === 0));
  }

  function campoDeTexto(el) {
    return el.matches("input:not(.qtd), textarea") && !dlg.contains(el);
  }

  function verContato() {
    var chegou = secaoContato.getBoundingClientRect().top < window.innerHeight * 0.6;
    if (chegou === noContato) return;
    noContato = chegou;
    atualizarBarra();
  }

  new IntersectionObserver(function (e) {
    heroVisivel = e[e.length - 1].intersectionRatio > 0.5;
    atualizarBarra();
  }, { threshold: [0, 0.5, 1] }).observe(topo);

  document.addEventListener("focusin", function (e) {
    if (!campoDeTexto(e.target)) return;
    clearTimeout(timerDigitando);
    digitando = true;
    atualizarBarra();
  });
  document.addEventListener("focusout", function () {
    if (!digitando) return;
    timerDigitando = setTimeout(function () { digitando = false; atualizarBarra(); }, 250);
  });

  var alturaVisivel = window.visualViewport.height;
  window.visualViewport.addEventListener("resize", function () {
    var altura = window.visualViewport.height;
    if (altura - alturaVisivel > 150) digitando = false;
    if (alturaVisivel - altura > 150 && campoDeTexto(document.activeElement)) digitando = true;
    alturaVisivel = altura;
    atualizarBarra();
  });

  var passos = $("#passos");
  function progressoPassos() {
    var lis = $$("li", passos);
    var inicio = lis[0].offsetTop;
    var trecho = lis[lis.length - 1].offsetTop - inicio;
    var r = passos.getBoundingClientRect();
    var p = !anima ? 1 : Math.max(0, Math.min(1, (window.innerHeight * 0.75 - r.top - 22) / trecho));
    passos.style.setProperty("--trecho", trecho + "px");
    passos.style.setProperty("--p", p.toFixed(3));
    lis.forEach(function (li) {
      li.classList.toggle("feito", p > 0 && p * trecho >= li.offsetTop - inicio - 1);
    });
  }

  var topoBtn = $("#topo-btn");
  var cabecalho = $("#cabecalho");
  var ticking = false;
  var ultimoY = window.scrollY;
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

  function carrossel(trilho) {
    var posicao = 0;
    var volta = 0;
    var ultimo = 0;
    var origemX = null;
    var origemScroll = 0;
    var pausaAte = 0;
    var naTela = false;
    var tocando = false;
    var sobre = false;
    function medir() {
      var nova = $(".trilha", trilho).offsetWidth;
      if (!nova || nova === volta) return;
      volta = nova;
      posicao = volta;
      trilho.scrollLeft = volta;
    }
    function mexer() {
      pausaAte = Date.now() + 900;
    }
    function soltar() {
      origemX = null;
      trilho.classList.remove("arrastando");
    }
    function largar() {
      tocando = false;
    }
    function andar(agora) {
      if (!naTela) return;
      var dt = Math.max(0, Math.min(agora - ultimo, 50));
      ultimo = agora;
      if (sobre || tocando || origemX !== null || Date.now() < pausaAte || trilho.matches(":focus-visible")) {
        posicao = trilho.scrollLeft;
      } else {
        if (Math.abs(trilho.scrollLeft - posicao) > 2) posicao = trilho.scrollLeft;
        posicao += dt * 0.035;
        trilho.scrollLeft = posicao;
      }
      window.requestAnimationFrame(andar);
    }
    trilho.addEventListener("scroll", function () {
      if (!volta) return;
      var x = trilho.scrollLeft;
      var salto = x >= volta * 1.5 ? -volta : (x <= volta * 0.5 ? volta : 0);
      if (salto) {
        trilho.scrollLeft = x + salto;
        posicao += salto;
        origemScroll += salto;
      }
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
    trilho.addEventListener("pointerup", soltar);
    trilho.addEventListener("pointercancel", soltar);
    trilho.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") sobre = true; });
    trilho.addEventListener("pointerleave", function () { sobre = false; });
    trilho.addEventListener("dragstart", function (e) { e.preventDefault(); });
    trilho.addEventListener("touchstart", function () { tocando = true; }, { passive: true });
    trilho.addEventListener("touchmove", mexer, { passive: true });
    trilho.addEventListener("touchend", largar, { passive: true });
    trilho.addEventListener("touchcancel", largar, { passive: true });
    trilho.addEventListener("wheel", mexer, { passive: true });
    trilho.addEventListener("keydown", mexer);
    window.addEventListener("resize", medir);
    window.addEventListener("load", medir);
    medir();
    if (!anima) return;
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

  function revelarCartoes() {
    var entrada = new IntersectionObserver(function (entradas) {
      entradas.filter(function (i) { return i.isIntersecting; }).forEach(function (i, n) {
        entrada.unobserve(i.target);
        i.target.classList.remove("espera");
        i.target.animate([{ opacity: 0, transform: "translateY(28px)" }, { opacity: 1, transform: "none" }], { duration: 520, delay: n * 90, easing: curva, fill: "backwards" });
      });
    }, { rootMargin: "0px 0px -8% 0px" });
    itens.forEach(function (li) {
      li.classList.add("espera");
      entrada.observe(li);
    });
  }

  function deslizarPergunta(d) {
    var resumo = $("summary", d);
    var corrente = null;
    resumo.addEventListener("click", function (e) {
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
  }

  $$("[data-ano]").forEach(function (s) { s.textContent = new Date().getFullYear(); });
  carrossel($("#marquee"));
  filtrar();
  pintar();
  progressoPassos();
  verContato();
  if (anima) {
    revelarCartoes();
    $$(".faq details").forEach(deslizarPergunta);
  }
})();
