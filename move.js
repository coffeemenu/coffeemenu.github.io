// The old address. Sends every visitor to the same page on coffebars.com. The first time, it also sends their saved
// data (favorites, stock levels, joined home, settings: the cf-* keys) in the link as #cfmove=<base64url JSON>,
// because a browser keeps saved data per address. Caches are left behind. Receiver: build/move_in.js.
(function () {
  var NEW = "https://coffebars.com", h = location.hash.replace(/^#/, "");
  try {
    if (!localStorage.getItem("cf-moved")) {
      var d = {}, n = 0;
      for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (/^cf-/.test(k) && !/cache|^cf-log$/.test(k)) { d[k] = localStorage.getItem(k); n++; } }
      if (n) {
        var u = new TextEncoder().encode(JSON.stringify(d)), b = "";
        for (var j = 0; j < u.length; j++) b += String.fromCharCode(u[j]);
        h = (h ? h + "&" : "") + "cfmove=" + btoa(b).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
      }
      localStorage.setItem("cf-moved", "1");
    }
  } catch (e) {}
  location.replace(NEW + location.pathname + location.search + (h ? "#" + h : ""));
})();
