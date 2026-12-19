/* The Legend · symptom search. Without JavaScript the form stays hidden and the shelves and A–Z do the work.
   Ranking: how much of the query a field covers first, then which field matched: name > alias > symptom > one-line. */
(function () {
  var form = document.getElementById("lg-search");
  if (!form) return;
  var input = document.getElementById("lg-q");
  var out = document.getElementById("lg-results");
  var STOP = {};
  ("a an and are as at be but by did do does for from get got had has have i in is it its me my no not of on or our so " +
   "that the then this to too us was we were what when why with you your").split(" ").forEach(function (w) { STOP[w] = 1; });
  var FIELDS = [["name", 4, "name"], ["aliases", 3, "also called"], ["symptoms", 2, "symptom"], ["one_line", 1, "meaning"]];
  var data = null, timer = null, MAX = 10;

  function norm(s) { return String(s).toLowerCase().replace(/[^a-z0-9]+/g, " ").trim(); }
  function tokens(q) { return norm(q).split(" ").filter(function (t) { return t.length > 1 && !STOP[t]; }); }
  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; });
  }

  // Coverage of one text: 1 if it holds the whole phrase, else the share of query tokens it contains.
  function cover(text, phrase, toks) {
    var t = norm(text);
    if (phrase && t.indexOf(phrase) >= 0) return 1;
    if (!toks.length) return 0;
    var n = 0;
    for (var i = 0; i < toks.length; i++) if (t.indexOf(toks[i]) >= 0) n++;
    return n / toks.length;
  }

  function search(q) {
    if (!data) return [];
    var phrase = norm(q), toks = tokens(q);
    if (!phrase) return [];
    var hits = [];
    data.forEach(function (c) {
      var best = null;
      FIELDS.forEach(function (f) {
        var vals = Array.isArray(c[f[0]]) ? c[f[0]] : [c[f[0]]];
        vals.forEach(function (v) {
          var q2 = cover(v, phrase, toks);
          if (q2 <= 0) return;
          var score = Math.round(q2 * 10) * 10 + f[1];
          if (!best || score > best.score) best = { score: score, field: f[2], text: v };
        });
      });
      if (best) hits.push({ c: c, score: best.score, field: best.field, text: best.text });
    });
    hits.sort(function (a, b) { return b.score - a.score || a.c.name.localeCompare(b.c.name); });
    return hits.slice(0, MAX);
  }

  function show(q) {
    q = q.trim();
    if (!q) { out.innerHTML = ""; return; }
    if (!data) { out.innerHTML = '<p>Search is still loading. You can also browse the <a href="a-z/">A–Z</a>.</p>'; return; }
    var hits = search(q);
    if (!hits.length) {
      out.innerHTML = '<p class="lg-zero">No concept matches “' + esc(q) + '”. Try the <a href="a-z/">A–Z</a>.</p>';
      return;
    }
    out.innerHTML = "<ol>" + hits.map(function (h) {
      var why = h.field === "name" ? h.c.shelf : "Matched " + h.field + ": " + h.text;
      return '<li data-id="' + esc(h.c.id) + '"><a href="' + esc(h.c.id) + '/"><span class="t">' + esc(h.c.name) +
        '</span><span class="why">' + esc(why) + '</span><span class="one">' + esc(h.c.one_line) + "</span></a></li>";
    }).join("") + '</ol><p style="margin-top:10px">Not it? Try the <a href="a-z/">A–Z</a>.</p>';
  }

  form.hidden = false;
  form.addEventListener("submit", function (e) { e.preventDefault(); show(input.value); });
  input.addEventListener("input", function () { clearTimeout(timer); timer = setTimeout(function () { show(input.value); }, 120); });

  fetch("search.json").then(function (r) { return r.json(); }).then(function (d) {
    data = d;
    var q = new URLSearchParams(location.search).get("q");
    if (q) input.value = q;
    if (input.value) show(input.value);
  }).catch(function () {
    out.innerHTML = '<p>Search could not load. Browse the <a href="a-z/">A–Z</a> instead.</p>';
  });

  window.legendSearch = function (q) { return search(q).map(function (h) { return h.c.id; }); };
})();
