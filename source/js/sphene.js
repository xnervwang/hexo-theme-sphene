(function() {
  'use strict';

  var configNode = document.getElementById('sphene-config');
  var config = {};
  try {
    config = JSON.parse(configNode ? configNode.textContent : '{}');
  } catch (err) {
    config = {};
  }

  function toArray(list) {
    return Array.prototype.slice.call(list);
  }

  function setupToc() {
    var links = toArray(document.querySelectorAll('.toc-nav .toc-link[href^="#"]'));
    if (!links.length) return;

    var byId = {};
    var headings = [];
    links.forEach(function(link) {
      var id;
      try {
        id = decodeURIComponent(link.getAttribute('href').slice(1));
      } catch (err) {
        return;
      }
      var target = document.getElementById(id);
      if (!target) return;
      if (!byId[id]) {
        byId[id] = [];
        headings.push(target);
      }
      byId[id].push(link);
    });
    if (!headings.length) return;
    headings.sort(function(a, b) {
      return a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;
    });

    var side = document.querySelector('.toc-side');
    var currentId = null;

    function activate(id) {
      if (id === currentId) return;
      currentId = id;
      links.forEach(function(link) { link.classList.remove('active'); });
      if (!id) return;
      byId[id].forEach(function(link) {
        link.classList.add('active');
        var item = link.parentNode;
        while (item && item.classList && !item.classList.contains('toc-nav')) {
          if (item.tagName === 'LI') {
            var own = item.querySelector(':scope > .toc-link');
            if (own) own.classList.add('active');
          }
          item = item.parentNode;
        }
      });
      if (side && side.scrollHeight > side.clientHeight) {
        var inSide = byId[id].filter(function(link) { return side.contains(link); })[0];
        if (inSide) side.scrollTop = Math.max(0, inSide.offsetTop - side.clientHeight / 2);
      }
    }

    function update() {
      var offset = 96;
      var found = null;
      for (var i = 0; i < headings.length; i++) {
        if (headings[i].getBoundingClientRect().top - offset <= 0) found = headings[i];
        else break;
      }
      activate(found ? found.id : null);
    }

    var pending = false;
    window.addEventListener('scroll', function() {
      if (pending) return;
      pending = true;
      window.requestAnimationFrame(function() {
        pending = false;
        update();
      });
    }, { passive: true });
    window.addEventListener('resize', update);
    update();
  }

  setupToc();
})();
