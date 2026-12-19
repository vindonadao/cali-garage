(function () {
  // ============================================
  // NAV TOGGLE / DROPDOWN
  // ============================================
  var btn = document.querySelector('.nav-toggle');
  var menu = document.getElementById('primary-nav');

  function setOpen(open) {
    if (menu) menu.classList.toggle('is-open', open);
    if (btn) btn.setAttribute('aria-expanded', open ? 'true' : 'false');
  }

  if (btn && menu) {
    btn.addEventListener('click', function (e) {
      e.stopPropagation();
      setOpen(!menu.classList.contains('is-open'));
    });

    menu.addEventListener('click', function (e) {
      var t = e.target;
      if (t && t.tagName === 'A') setOpen(false);
    });

    document.addEventListener('click', function (e) {
      if (!menu.classList.contains('is-open')) return;
      if (menu.contains(e.target)) return;
      if (btn.contains(e.target)) return;
      setOpen(false);
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && menu.classList.contains('is-open')) {
        setOpen(false);
      }
    });
  }

  // ============================================
  // FOOTER YEAR
  // ============================================
  var y = document.getElementById('year');
  if (y) y.textContent = new Date().getFullYear();

  // ============================================
  // BUSINESS STATUS (rev-0.7 v6)
  // Aberto seg a sex, 7h30 às 12h e 14h às 18h (horário America/Sao_Paulo).
  // Fecha para o almoço entre 12h e 14h.
  // Fechado em sábado, domingo e feriados nacionais.
  // Feriados móveis (Páscoa, Carnaval, Sexta Santa, Corpus Christi)
  // calculados via algoritmo Anonymous Gregorian Computus.
  // ============================================
  function getBrazilNow() {
    var now = new Date();
    var fmt = new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/Sao_Paulo',
      year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit',
      weekday: 'short', hour12: false
    });
    var parts = {};
    fmt.formatToParts(now).forEach(function (p) {
      if (p.type !== 'literal') parts[p.type] = p.value;
    });
    return {
      year: parseInt(parts.year, 10),
      month: parseInt(parts.month, 10),
      day: parseInt(parts.day, 10),
      hour: parseInt(parts.hour, 10),
      minute: parseInt(parts.minute, 10),
      weekday: parts.weekday
    };
  }

  function easterMonthDay(year) {
    var a = year % 19;
    var b = Math.floor(year / 100);
    var c = year % 100;
    var d = Math.floor(b / 4);
    var e = b % 4;
    var f = Math.floor((b + 8) / 25);
    var g = Math.floor((b - f + 1) / 3);
    var h = (19 * a + b - d - g + 15) % 30;
    var i = Math.floor(c / 4);
    var k = c % 4;
    var l = (32 + 2 * e + 2 * i - h - k) % 7;
    var m = Math.floor((a + 11 * h + 22 * l) / 451);
    var month = Math.floor((h + l - 7 * m + 114) / 31);
    var day = ((h + l - 7 * m + 114) % 31) + 1;
    return { month: month, day: day };
  }

  function pad2(n) { return n < 10 ? '0' + n : '' + n; }
  function key(month, day) { return pad2(month) + '-' + pad2(day); }

  // Feriados de quem opera em Santos/SP: nacionais + estadual de SP +
  // municipais (Lei Orgânica de Santos, art. 245). Sexta-feira Santa e
  // Finados são municipais aqui também, e já entram pela lista nacional.
  function holidaysBR(year) {
    var easter = easterMonthDay(year);
    var easterDate = new Date(Date.UTC(year, easter.month - 1, easter.day));
    function offset(days) {
      var d = new Date(easterDate.getTime() + days * 86400000);
      return key(d.getUTCMonth() + 1, d.getUTCDate());
    }
    return {
      '01-01': true,            // Confraternização Universal
      '01-26': true,            // Aniversário de Santos (municipal)
      [offset(-48)]: true,      // Carnaval segunda
      [offset(-47)]: true,      // Carnaval terça
      [offset(-2)]: true,       // Sexta-feira Santa
      '04-21': true,            // Tiradentes
      '05-01': true,            // Dia do Trabalho
      [offset(60)]: true,       // Corpus Christi
      '07-09': true,            // Revolução Constitucionalista (estadual SP)
      '09-07': true,            // Independência
      '09-08': true,            // N. Sra. do Monte Serrat, padroeira (municipal)
      '10-12': true,            // N. Sra. Aparecida
      '11-02': true,            // Finados
      '11-15': true,            // Proclamação da República
      '11-20': true,            // Consciência Negra (federal desde 2024)
      '12-25': true             // Natal
    };
  }

  // ============================================
  // RECESSOS (rev-0.14)
  // Períodos em que a oficina fecha fora do calendário de feriados:
  // férias coletivas, recesso de fim de ano. Datas inclusivas, no fuso
  // de São Paulo. Passado o 'fim', o site volta sozinho ao horário
  // normal; a entrada antiga pode ficar aqui sem efeito.
  // Para um recesso novo, basta acrescentar uma linha.
  // ============================================
  var RECESSOS = [
    {
      inicio: '2026-12-19', fim: '2027-01-03', estado: 'de férias', selo: 'Férias',
      // Opcional: frase solta entre a volta e o aviso do WhatsApp.
      brincadeira: 'Até lá, a gente não quer nem ouvir falar de carro.'
    }
  ];

  function dataNum(ano, mes, dia) { return ano * 10000 + mes * 100 + dia; }
  function isoNum(iso) { return parseInt(iso.replace(/-/g, ''), 10); }

  function recessoEm(ano, mes, dia) {
    var n = dataNum(ano, mes, dia);
    for (var i = 0; i < RECESSOS.length; i++) {
      var r = RECESSOS[i];
      if (n >= isoNum(r.inicio) && n <= isoNum(r.fim)) return r;
    }
    return null;
  }

  // Janelas em minutos desde a meia-noite: manhã 7h30–12h, tarde 14h–18h.
  var MANHA_INICIO = 7 * 60 + 30;
  var MANHA_FIM = 12 * 60;
  var TARDE_INICIO = 14 * 60;
  var TARDE_FIM = 18 * 60;

  // 'aberto' | 'almoco' | 'fechado'
  function businessState(t) {
    if (recessoEm(t.year, t.month, t.day)) return 'fechado';
    if (t.weekday === 'Sat' || t.weekday === 'Sun') return 'fechado';
    var hols = holidaysBR(t.year);
    if (hols[key(t.month, t.day)]) return 'fechado';

    var min = t.hour * 60 + t.minute;
    if (min >= MANHA_INICIO && min < MANHA_FIM) return 'aberto';
    if (min >= TARDE_INICIO && min < TARDE_FIM) return 'aberto';
    if (min >= MANHA_FIM && min < TARDE_INICIO) return 'almoco';
    return 'fechado';
  }

  function updateStatus() {
    var el = document.getElementById('biz-status');
    if (!el) return;
    var t = getBrazilNow();
    var estado = businessState(t);
    var aberto = estado === 'aberto';
    var rec = recessoEm(t.year, t.month, t.day);
    el.classList.toggle('status-open', aberto);
    el.classList.toggle('status-closed', !aberto && !rec);
    el.classList.toggle('status-recesso', !!rec);
    var txt = el.querySelector('.status-text');
    if (!txt) return;
    // No almoço o cliente precisa saber que voltamos hoje, não que fechou o dia.
    if (rec) {
      var nx = nextOpening(t);
      txt.textContent = rec.selo + (nx ? ' · volta ' + nx.d + '/' + nx.m : '');
    }
    else if (estado === 'aberto') txt.textContent = 'Aberto agora';
    else if (estado === 'almoco') txt.textContent = 'Volta às 14h';
    else txt.textContent = 'Fechado agora';
  }

  // ============================================
  // CTA DE WHATSAPP FORA DO HORÁRIO (rev-0.9.6)
  // A oficina não trabalha por agendamento: o WhatsApp só é
  // atendido durante o expediente. Fora dele os CTAs ficam
  // inativos e dizem quando a oficina volta a atender, em vez
  // de mandar o visitante para uma conversa sem resposta.
  // Marcados com [data-wa-cta]. Os links de referência (número
  // no rodapé e na Política de Privacidade) ficam sempre ativos:
  // são canal de contato e de exercício de direitos da LGPD.
  // ============================================
  var DIAS_CURTOS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
  var DIAS_EXTENSO = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
  var HORARIO_TXT = 'Funcionamos de segunda a sexta, 7h30 às 12h e 14h às 18h.';

  var MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho',
    'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];

  function isDiaUtil(weekdayNum, ano, mes, dia) {
    if (weekdayNum === 0 || weekdayNum === 6) return false;
    if (recessoEm(ano, mes, dia)) return false;
    return !holidaysBR(ano)[key(mes, dia)];
  }

  // Quando a oficina volta a atender.
  // { dia: 'hoje'|'amanhã'|'seg'..., hora, wd, d, m } (wd = 0..6, d/m = data)
  function nextOpening(t) {
    var base = new Date(Date.UTC(t.year, t.month - 1, t.day));
    var min = t.hour * 60 + t.minute;
    var wdHoje = base.getUTCDay();

    if (isDiaUtil(wdHoje, t.year, t.month, t.day)) {
      if (min < MANHA_INICIO) return { dia: 'hoje', hora: '7h30', wd: wdHoje, d: t.day, m: t.month };
      if (min >= MANHA_FIM && min < TARDE_INICIO) return { dia: 'hoje', hora: '14h', wd: wdHoje, d: t.day, m: t.month };
    }

    // 90 dias cobrem qualquer recesso realista somado aos feriados.
    for (var i = 1; i <= 90; i++) {
      var n = new Date(base.getTime() + i * 86400000);
      var ano = n.getUTCFullYear();
      var mes = n.getUTCMonth() + 1;
      var dia = n.getUTCDate();
      if (!isDiaUtil(n.getUTCDay(), ano, mes, dia)) continue;
      return {
        dia: i === 1 ? 'amanhã' : DIAS_CURTOS[n.getUTCDay()],
        hora: '7h30', wd: n.getUTCDay(), d: dia, m: mes
      };
    }
    return null;
  }

  // Frase do recesso. Dá a data cheia da volta: em férias, "segunda" sozinha
  // não diz qual segunda.
  function recessoLabel(t, rec) {
    var nx = nextOpening(t);
    var frase = 'A oficina está ' + rec.estado;
    if (!nx) return frase + '.';
    return frase + ' e volta na ' + DIAS_EXTENSO[nx.wd] + ', ' + nx.d + ' de ' +
      MESES[nx.m - 1] + '.' + (rec.brincadeira ? ' ' + rec.brincadeira : '') +
      ' O WhatsApp é liberado no dia ' + nx.d + ', às ' + nx.hora + '.';
  }

  // curto = rótulo do botão do topo, que não pode quebrar linha no mobile.
  // O rótulo longo começa pelo estado ('Fechado', 'Almoço') porque um botão
  // apagado dizendo só 'Abre ter às 7h30' não diz ao visitante o que ele era.
  function closedLabel(t, curto) {
    var nx = nextOpening(t);
    if (!nx) return curto ? 'Fechado' : 'Fechado agora';
    if (curto) return nx.dia === 'hoje' ? ('Volta ' + nx.hora) : 'Fechado';
    if (nx.dia === 'hoje') {
      return nx.hora === '14h'
        ? 'Almoço · volta às 14h'
        : 'Fechado · abre às ' + nx.hora;
    }
    return 'Fechado · abre ' + nx.dia + ' às ' + nx.hora;
  }

  // Frase completa da tarja e do tooltip. Usa dia por extenso porque aqui
  // sobra espaço, ao contrário do rótulo do botão.
  // Diz explicitamente que o WhatsApp destrava junto com a oficina, senão o
  // visitante acha que o botão quebrou em vez de estar fora de horário.
  function bannerLabel(t) {
    var rec = recessoEm(t.year, t.month, t.day);
    if (rec) return recessoLabel(t, rec);
    var nx = nextOpening(t);
    if (!nx) return 'Fechado agora.';
    if (nx.dia === 'hoje') {
      return nx.hora === '14h'
        ? 'Fechado para o almoço. O WhatsApp é liberado de volta às 14h.'
        : 'Fechado agora. O WhatsApp é liberado hoje às ' + nx.hora + '.';
    }
    if (nx.dia === 'amanhã') {
      return 'Fechado agora. O WhatsApp é liberado amanhã às ' + nx.hora + '.';
    }
    var i = DIAS_CURTOS.indexOf(nx.dia);
    var dia = i >= 0 ? DIAS_EXTENSO[i] : nx.dia;
    return 'Fechado agora. O WhatsApp é liberado na ' + dia + ' às ' + nx.hora + '.';
  }

  function updateClosedBanner(t, aberto) {
    var b = document.getElementById('closed-banner');
    if (!b) return;
    if (aberto) {
      b.hidden = true;
      b.classList.remove('is-recesso');
      document.body.classList.remove('is-banner-on');
      document.body.style.removeProperty('--banner-h');
      return;
    }
    var rec = recessoEm(t.year, t.month, t.day);
    b.classList.toggle('is-recesso', !!rec);
    if (rec) {
      // Faixa amarela com selo. Sem o horário normal no fim: a frase já
      // diz quando volta, e no celular a faixa ficaria com 4 linhas.
      b.textContent = '';
      var selo = document.createElement('span');
      selo.className = 'banner-selo';
      selo.textContent = rec.selo;
      var frase = document.createElement('span');
      frase.className = 'banner-frase';
      frase.textContent = recessoLabel(t, rec);
      b.appendChild(selo);
      // Espaço só para leitor de tela e cópia; no flex ele não ocupa lugar.
      b.appendChild(document.createTextNode(' '));
      b.appendChild(frase);
    } else {
      b.textContent = bannerLabel(t) + ' ' + HORARIO_TXT;
    }
    b.hidden = false;
    document.body.classList.add('is-banner-on');
    syncBannerHeight();
  }

  // Altura real da tarja em --banner-h, que empurra o header para baixo.
  // Medir só no tick deixava o menu coberto por até 60s quando a tarja
  // mudava de altura depois: janela redimensionada, fonte chegando depois
  // e quebrando a frase em mais uma linha (rev-0.14.1).
  function syncBannerHeight() {
    var b = document.getElementById('closed-banner');
    if (!b || b.hidden) return;
    document.body.style.setProperty('--banner-h', b.offsetHeight + 'px');
  }

  (function watchBannerHeight() {
    var b = document.getElementById('closed-banner');
    if (!b) return;
    if (typeof ResizeObserver === 'function') {
      new ResizeObserver(syncBannerHeight).observe(b);
    } else {
      window.addEventListener('resize', syncBannerHeight);
    }
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(syncBannerHeight);
    }
  })();

  // Asterisco no "Pronto para resolver hoje?" do bloco final da home.
  // Fora do expediente o "hoje" não se cumpre, então ganha nota de rodapé.
  function updateCtaAsterisk(t, aberto) {
    var ast = document.getElementById('cta-asterisk');
    var nota = document.getElementById('cta-note');
    if (!ast || !nota) return;
    if (aberto) {
      ast.hidden = true;
      nota.hidden = true;
      nota.textContent = '';
      return;
    }
    ast.hidden = false;
    nota.innerHTML = '* ' + bannerLabel(t) + ' ' + HORARIO_TXT +
      ' <a href="./contato.html">Ver horários e endereço</a>';
    nota.hidden = false;
  }

  // Destino do CTA fora do expediente. Na página de contato aponta para a
  // própria seção de horário; nas demais, para a página de contato.
  var DESTINO_FECHADO = /contato(\.html)?$/.test(location.pathname)
    ? '#horarios'
    : './contato.html#horarios';

  function updateWhatsappCtas() {
    var ctas = document.querySelectorAll('[data-wa-cta]');
    if (!ctas.length) return;
    var t = getBrazilNow();
    var aberto = businessState(t) === 'aberto';

    for (var i = 0; i < ctas.length; i++) {
      var el = ctas[i];

      // Primeira passada: guarda o estado original do link.
      if (el.getAttribute('data-wa-href') === null) {
        el.setAttribute('data-wa-href', el.getAttribute('href') || '');
        el.setAttribute('data-wa-text', (el.textContent || '').trim());
        el.setAttribute('data-wa-aria', el.getAttribute('aria-label') || '');
      }

      var soIcone = el.querySelector('svg') !== null;
      var ariaOriginal = el.getAttribute('data-wa-aria');

      if (aberto) {
        el.setAttribute('href', el.getAttribute('data-wa-href'));
        el.classList.remove('is-offhours');
        el.removeAttribute('aria-disabled');
        el.removeAttribute('tabindex');
        el.hidden = false;
        // WhatsApp abre fora do site, então volta a ser _blank.
        el.setAttribute('target', '_blank');
        el.setAttribute('rel', 'noopener');
        el.setAttribute('title', 'Aberto agora, o WhatsApp está liberado. ' + HORARIO_TXT);
        if (!soIcone) el.textContent = el.getAttribute('data-wa-text');
        if (ariaOriginal) el.setAttribute('aria-label', ariaOriginal);
        else el.removeAttribute('aria-label');
      } else {
        var frase = bannerLabel(t) + ' ' + HORARIO_TXT;
        el.classList.add('is-offhours');
        el.removeAttribute('aria-disabled');
        el.removeAttribute('tabindex');
        el.setAttribute('title', frase);

        // O flutuante é um ícone de WhatsApp: mandá-lo para outra página seria
        // enganoso, então ele some enquanto a oficina está fechada.
        if (soIcone) {
          el.hidden = true;
          el.removeAttribute('href');
          continue;
        }

        // O CTA deixa de ser botão morto e vira caminho para horário e endereço.
        // Destino interno: tira o target=_blank herdado dos links de WhatsApp,
        // senão o clique abre uma aba nova em vez de navegar.
        el.removeAttribute('target');
        el.removeAttribute('rel');
        el.setAttribute('href', DESTINO_FECHADO);
        el.textContent = el.classList.contains('nav-cta') ? 'Horários' : 'Ver endereço e horários';
        el.setAttribute('aria-label', frase + ' Ver endereço e horários.');
      }
    }
  }

  // Aviso dentro do bloco de horário da página de contato, que é para onde
  // os CTAs apontam com a oficina fechada. Sem ele, quem clica chega a uma
  // tabela de horário normal em plenas férias.
  function updateHorariosAviso(t) {
    var el = document.getElementById('horarios-aviso');
    if (!el) return;
    var rec = recessoEm(t.year, t.month, t.day);
    if (!rec) {
      el.hidden = true;
      el.textContent = '';
      return;
    }
    el.textContent = recessoLabel(t, rec);
    el.hidden = false;
  }

  function tick() {
    var t = getBrazilNow();
    var aberto = businessState(t) === 'aberto';
    updateStatus();
    updateClosedBanner(t, aberto);
    updateHorariosAviso(t);
    updateCtaAsterisk(t, aberto);
    updateWhatsappCtas();
  }

  // Rede de segurança: se um clique escapar antes do estado ser aplicado,
  // ou se algo reintroduzir o href, o link fechado não navega.
  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest ? e.target.closest('[data-wa-cta]') : null;
    // Rede de segurança: CTA sem href não navega para lugar nenhum.
    if (a && !a.getAttribute('href')) {
      e.preventDefault();
      e.stopPropagation();
    }
  }, true);

  tick();
  // Re-checa a cada minuto pra refletir transições de horário sem reload
  setInterval(tick, 60000);
})();
