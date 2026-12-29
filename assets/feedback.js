/* messfilm 의견함 — 정적 페이지 하나.
   - 언어: ?lang=ko|en 이 있으면 그것, 없으면 기기 언어(한국어면 한국어, 아니면 영어).
   - 앱: ?app=<id> (config.json 의 apps). 없거나 모르는 값이면 전체.
   - 글: posts.json (배열). 최신순. 글은 textContent 로만 넣는다(HTML 해석 안 함).
   - 밖으로 보내는 요청·추적·저장 없음. ?theme=light|dark 는 미리보기용.
   <head> 에서 defer 없이 불러 언어·테마를 먼저 정하고, 나머지는 DOM 준비 뒤에 한다. */
(function () {
  "use strict";

  var root = document.documentElement;
  var params;
  try { params = new URLSearchParams(location.search); } catch (e) { params = { get: function () { return null; } }; }

  // ---------- 언어·테마 (먼저) ----------
  var forcedLang = params.get("lang");
  if (forcedLang !== "ko" && forcedLang !== "en") forcedLang = null;
  var lang = forcedLang || (function () {
    var langs = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || "ko"];
    return /^ko\b/i.test(langs[0] || "") ? "ko" : "en";
  })();
  root.setAttribute("data-lang", lang);
  root.lang = lang;
  var theme = params.get("theme");
  if (theme === "light" || theme === "dark") root.setAttribute("data-theme", theme);

  // ---------- 고정 문구 ----------
  var T = {
    ko: {
      all: "전체",
      apps: "messfilm 앱",
      subjectAll: "[messfilm] 의견",
      subject: function (n) { return "[" + n + "] 의견"; },
      status: { received: "받음", planned: "고칠 예정", fixed: "고침", answered: "답함" },
      fixedIn: function (v) { return v + "에서 고침"; },
      reply: "messfilm의 답",
      date: function (y, m, d) { return y + "년 " + m + "월 " + d + "일"; },
      titleApp: function (n) { return n + " 의견함 — messfilm"; }
    },
    en: {
      all: "All",
      apps: "messfilm apps",
      subjectAll: "[messfilm] feedback",
      subject: function (n) { return "[" + n + "] feedback"; },
      status: { received: "Received", planned: "Planned", fixed: "Fixed", answered: "Answered" },
      fixedIn: function (v) { return "Fixed in " + v; },
      reply: "Reply from messfilm",
      date: function (y, m, d) {
        var M = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
        return M[m - 1] + " " + d + ", " + y;
      },
      titleApp: function (n) { return n + " feedback — messfilm"; }
    }
  };
  var t = T[lang];

  // config.json 을 못 읽을 때 쓰는 기본값 (config.json 과 같은 내용)
  var FALLBACK = {
    feedbackUrl: "mailto:messfilm@gmail.com",
    apps: [
      { id: "quiet-hour", name: "Quiet Hour" },
      { id: "round-running", name: "Round Running" },
      { id: "eraum", name: "Eraum" },
      { id: "mess-film", name: "mess+film" },
      { id: "snore-pals", name: "Snore Pals" },
      { id: "zombie-knight", name: "Zombie Knight", nameKo: "좀비 기사" }
    ]
  };

  // ---------- 도우미 ----------
  function getJSON(url) {
    return fetch(url, { cache: "no-cache", credentials: "omit" }).then(function (r) {
      if (!r.ok) throw new Error(url + " " + r.status);
      return r.json();
    });
  }

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  // "YYYY-MM-DD" (뒤에 시각이 붙어도 됨) → 비교용 숫자와 표시 문자열. 시간대 때문에 날짜가 밀리지 않게 직접 자른다.
  function parseDate(s) {
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(typeof s === "string" ? s : "");
    if (!m) return null;
    return { key: s, label: t.date(+m[1], +m[2], +m[3]), iso: m[1] + "-" + m[2] + "-" + m[3] };
  }

  function str(v) { return typeof v === "string" ? v.trim() : (typeof v === "number" ? String(v) : ""); }

  // 화면에 보일 앱 이름. 한국어 화면이고 nameKo 가 있으면 그것, 아니면 name.
  function appName(a) { return (lang === "ko" && str(a.nameKo)) || a.name; }
  function appNameLang(a) { return lang === "ko" && str(a.nameKo) ? "ko" : "en"; }

  // 의견 보내기 주소. mailto: 면 제목을 붙이고, http(s) 폼이면 {app} {lang} {subject} 자리를 채운다.
  function feedbackHref(url, appId, subject) {
    url = str(url);
    if (/^mailto:/i.test(url)) {
      if (/[?&]subject=/i.test(url)) return url;
      return url + (url.indexOf("?") < 0 ? "?" : "&") + "subject=" + encodeURIComponent(subject);
    }
    if (/^https?:\/\//i.test(url)) {
      return url
        .replace(/\{app\}/g, encodeURIComponent(appId || ""))
        .replace(/\{lang\}/g, encodeURIComponent(lang))
        .replace(/\{subject\}/g, encodeURIComponent(subject));
    }
    return null;
  }

  function withParams(app) {
    var q = [];
    if (app) q.push("app=" + encodeURIComponent(app));
    if (forcedLang) q.push("lang=" + forcedLang);
    if (theme === "light" || theme === "dark") q.push("theme=" + theme);
    return q.length ? "?" + q.join("&") : "./";
  }

  // ---------- 그리기 ----------
  function setup(config) {
    var apps = Array.isArray(config.apps) && config.apps.length ? config.apps : FALLBACK.apps;
    var byId = {};
    apps.forEach(function (a) { if (a && a.id) byId[a.id] = a; });

    var appId = params.get("app");
    var app = appId && byId[appId] ? byId[appId] : null;
    if (!app) appId = null;

    // 강조색 하나
    if (app && /^#[0-9a-f]{3,8}$/i.test(str(app.accent))) root.style.setProperty("--accent", app.accent);

    // 제목·머리글
    var eyebrow = document.getElementById("app-eyebrow");
    if (eyebrow) {
      eyebrow.textContent = app ? appName(app) : t.apps;
      eyebrow.lang = app ? appNameLang(app) : lang;
    }
    document.title = app ? t.titleApp(appName(app)) : (root.getAttribute("data-title-" + lang) || document.title);

    // 탭: 지금 앱 표시, 언어 강제값 유지
    var tabs = document.querySelectorAll(".tabs a[data-app]");
    for (var i = 0; i < tabs.length; i++) {
      var id = tabs[i].getAttribute("data-app") || null;
      tabs[i].href = withParams(id);
      if (id === appId) tabs[i].setAttribute("aria-current", "page");
      else tabs[i].removeAttribute("aria-current");
    }

    // 언어 바꾸기 링크: 지금 앱 유지
    var langLinks = document.querySelectorAll("[data-lang-link]");
    for (var j = 0; j < langLinks.length; j++) {
      var l = langLinks[j].getAttribute("data-lang-link");
      var q = ["lang=" + l];
      if (appId) q.unshift("app=" + encodeURIComponent(appId));
      if (theme === "light" || theme === "dark") q.push("theme=" + theme);
      langLinks[j].href = "?" + q.join("&");
    }

    // 의견 남기기 버튼: 앱별 값 → 공통 값 → 기본 메일
    var subject = app ? t.subject(appName(app)) : t.subjectAll;
    var href = (app && feedbackHref(app.feedbackUrl, appId, subject))
      || feedbackHref(config.feedbackUrl, appId, subject)
      || feedbackHref(FALLBACK.feedbackUrl, appId, subject);
    var send = document.getElementById("send");
    if (send) {
      send.href = href;
      if (/^https?:/i.test(href)) { send.target = "_blank"; send.rel = "noopener noreferrer"; }
      else { send.removeAttribute("target"); send.removeAttribute("rel"); }
    }

    return { appId: appId, byId: byId };
  }

  function render(posts, ctx) {
    var list = document.getElementById("posts");
    var STATUS = ["received", "planned", "fixed", "answered"];

    var items = (Array.isArray(posts) ? posts : [])
      .filter(function (p) { return p && typeof p === "object" && str(p.text) && str(p.app); })
      .filter(function (p) { return !ctx.appId || p.app === ctx.appId; })
      .map(function (p, i) { return { p: p, d: parseDate(p.date), i: i }; })
      .sort(function (a, b) {
        var ak = a.d ? a.d.key : "", bk = b.d ? b.d.key : "";
        if (ak !== bk) return ak < bk ? 1 : -1;
        return b.i - a.i; // 같은 날이면 파일에서 뒤에 있는 글이 위로
      });

    items.forEach(function (it) {
      var p = it.p;
      var li = el("li", "post");
      if (p.lang === "ko" || p.lang === "en") li.lang = p.lang;
      if (str(p.id)) li.id = "post-" + str(p.id).replace(/[^A-Za-z0-9_-]/g, "");

      var meta = el("p", "post-meta");
      meta.lang = lang;
      var a = ctx.byId[p.app];
      if (a && /^#[0-9a-f]{3,8}$/i.test(str(a.accent))) li.style.setProperty("--accent", a.accent);
      if (!ctx.appId) {
        var name = el("span", "post-app", a ? appName(a) : str(p.app));
        name.lang = a ? appNameLang(a) : "en";
        meta.appendChild(name);
      }
      if (it.d) {
        var time = el("time", "post-date", it.d.label);
        time.dateTime = it.d.iso;
        meta.appendChild(time);
      }
      var status = STATUS.indexOf(p.status) >= 0 ? p.status : "received";
      var label = status === "fixed" && str(p.fixedIn) ? t.fixedIn(str(p.fixedIn)) : t.status[status];
      var badge = el("span", "status status-" + status, label);
      meta.appendChild(badge);
      li.appendChild(meta);

      li.appendChild(el("p", "post-text", str(p.text)));

      if (str(p.reply)) {
        var reply = el("div", "reply");
        var head = el("p", "reply-head");
        head.lang = lang;
        head.appendChild(el("span", "reply-who", t.reply));
        var rd = parseDate(p.replyDate);
        if (rd) {
          var rt = el("time", "post-date", rd.label);
          rt.dateTime = rd.iso;
          head.appendChild(rt);
        }
        reply.appendChild(head);
        reply.appendChild(el("p", "reply-text", str(p.reply)));
        li.appendChild(reply);
      }
      list.appendChild(li);
    });

    document.getElementById("state-empty").hidden = items.length > 0;
  }

  function start() {
    var loading = document.getElementById("state-loading");
    setup(FALLBACK); // config.json 을 받기 전에도 탭·버튼이 바로 맞게
    getJSON("config.json")
      .catch(function () { return FALLBACK; })
      .then(function (config) {
        var ctx = setup(config || FALLBACK);
        return getJSON("posts.json").then(function (posts) {
          if (!Array.isArray(posts)) throw new Error("posts.json is not an array");
          render(posts, ctx);
        });
      })
      .catch(function () {
        document.getElementById("state-error").hidden = false;
      })
      .then(function () { if (loading) loading.hidden = true; });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
