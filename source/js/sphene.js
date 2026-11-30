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

  function codeText(block) {
    var code = block.querySelector('td.code pre') || block.querySelector('pre') || block;
    var lines = code.querySelectorAll('.line');
    if (lines.length) {
      return toArray(lines).map(function(line) { return line.textContent; }).join('\n');
    }
    return code.innerText;
  }

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text);
    }
    return new Promise(function(resolve, reject) {
      var area = document.createElement('textarea');
      area.value = text;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.top = '-1000px';
      document.body.appendChild(area);
      area.select();
      var ok = false;
      try {
        ok = document.execCommand('copy');
      } catch (err) {
        ok = false;
      }
      document.body.removeChild(area);
      if (ok) resolve(); else reject(new Error('copy failed'));
    });
  }

  function setupCopyButtons() {
    var strings = config.copy;
    if (!strings) return;
    var blocks = toArray(document.querySelectorAll('.prose figure.highlight, .prose pre'))
      .filter(function(node) {
        return node.tagName !== 'PRE' || (!node.closest('figure.highlight') && !node.querySelector('figure.highlight'));
      });
    blocks.forEach(function(block) {
      var wrapper = document.createElement('div');
      wrapper.className = 'code-block';
      block.parentNode.insertBefore(wrapper, block);
      wrapper.appendChild(block);

      var button = document.createElement('button');
      button.type = 'button';
      button.className = 'code-copy';
      button.textContent = strings.copy;
      wrapper.appendChild(button);

      var timer = null;
      button.addEventListener('click', function() {
        var done = function(label) {
          button.textContent = label;
          button.classList.add('is-done');
          clearTimeout(timer);
          timer = setTimeout(function() {
            button.textContent = strings.copy;
            button.classList.remove('is-done');
          }, 1600);
        };
        copyText(codeText(block)).then(function() {
          done(strings.copied);
        }, function() {
          done(strings.failed);
        });
      });
    });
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

  setupCopyButtons();
  setupToc();
})();
