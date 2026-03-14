(function () {
  'use strict';

  var API_BASE = window.UX_FRICTION_API || 'http://localhost:3001';
  var WEBSITE_ID = window.UX_FRICTION_WEBSITE_ID || 'demo';
  var BATCH_SIZE = 10;
  var FLUSH_MS = 3000;
  var queue = [];
  var lastScrollDepth = 0;
  var scrollTimer = null;

  function guid() {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
      var r = (Math.random() * 16) | 0;
      var v = c === 'x' ? r : (r & 0x3) | 0x8;
      return v.toString(16);
    });
  }

  var sessionId = sessionStorage.getItem('ux_friction_sid') || guid();
  sessionStorage.setItem('ux_friction_sid', sessionId);

  function isInteractive(el) {
    if (!el || !el.tagName) return false;
    var tag = (el.tagName || '').toLowerCase();
    var role = (el.getAttribute && el.getAttribute('role')) || '';
    var href = el.getAttribute && el.getAttribute('href');
    if (tag === 'a' && href) return true;
    if (tag === 'button') return true;
    if (tag === 'input' || tag === 'select' || tag === 'textarea') return true;
    if (role === 'button' || role === 'link') return true;
    if (el.onclick || (el.getAttribute && el.getAttribute('onclick'))) return true;
    return false;
  }

  function getElementInfo(el) {
    if (!el) return { tag: 'unknown', id: '', className: '', text: '', isInteractive: false };
    var tag = (el.tagName || '').toLowerCase();
    var id = (el.id || '').slice(0, 100);
    var className = (el.className && typeof el.className === 'string' ? el.className : '').slice(0, 200);
    var text = (el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 100);
    return {
      tag: tag,
      id: id,
      className: className,
      text: text,
      isInteractive: isInteractive(el),
    };
  }

  function push(eventType, payload) {
    var doc = document.documentElement;
    var body = document.body;
    var scrollTop = window.pageYOffset || doc.scrollTop || body.scrollTop || 0;
    var scrollHeight = (doc.scrollHeight || body.scrollHeight) - (window.innerHeight || doc.clientHeight);
    var scrollDepth = scrollHeight > 0 ? Math.round((scrollTop / scrollHeight) * 100) : 0;

    queue.push({
      type: eventType,
      pageUrl: window.location.href,
      timestamp: new Date().toISOString(),
      scrollDepth: scrollDepth,
      x: payload.x,
      y: payload.y,
      elementTag: payload.elementTag,
      elementId: payload.elementId,
      elementClass: payload.elementClass,
      elementText: payload.elementText,
      isInteractive: payload.isInteractive,
    });

    if (queue.length >= BATCH_SIZE) flush();
  }

  function flush() {
    if (queue.length === 0) return;
    var batch = queue.splice(0, 100);
    var xhr = new XMLHttpRequest();
    xhr.open('POST', API_BASE + '/api/events/ingest', true);
    xhr.setRequestHeader('Content-Type', 'application/json');
    xhr.send(
      JSON.stringify({
        websiteId: WEBSITE_ID,
        sessionId: sessionId,
        events: batch,
      })
    );
  }

  document.addEventListener(
    'click',
    function (e) {
      var info = getElementInfo(e.target);
      push('click', {
        x: e.clientX,
        y: e.clientY,
        elementTag: info.tag,
        elementId: info.id,
        elementClass: info.className,
        elementText: info.text,
        isInteractive: info.isInteractive,
      });
    },
    { capture: true, passive: true }
  );

  window.addEventListener(
    'scroll',
    function () {
      if (scrollTimer) clearTimeout(scrollTimer);
      scrollTimer = setTimeout(function () {
        var doc = document.documentElement;
        var body = document.body;
        var scrollTop = window.pageYOffset || doc.scrollTop || body.scrollTop || 0;
        var scrollHeight = (doc.scrollHeight || body.scrollHeight) - (window.innerHeight || doc.clientHeight);
        var scrollDepth = scrollHeight > 0 ? Math.round((scrollTop / scrollHeight) * 100) : 0;
        if (scrollDepth !== lastScrollDepth) {
          lastScrollDepth = scrollDepth;
          push('scroll', { x: 0, y: 0, elementTag: '', elementId: '', elementClass: '', elementText: '', isInteractive: false });
        }
        scrollTimer = null;
      }, 150);
    },
    { passive: true }
  );

  var lastMove = 0;
  document.addEventListener(
    'mousemove',
    function (e) {
      var now = Date.now();
      if (now - lastMove < 100) return;
      lastMove = now;
      var info = getElementInfo(e.target);
      push('mousemove', {
        x: e.clientX,
        y: e.clientY,
        elementTag: info.tag,
        elementId: info.id,
        elementClass: info.className,
        elementText: info.text,
        isInteractive: info.isInteractive,
      });
    },
    { passive: true }
  );

  setInterval(flush, FLUSH_MS);
  window.addEventListener('beforeunload', flush);
})();
