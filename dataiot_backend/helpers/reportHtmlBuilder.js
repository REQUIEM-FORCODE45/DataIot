function esc(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function textOf(comp) {
  return (comp.children || [])
    .filter(function (c) { return typeof c === 'string'; })
    .join(' ');
}

function kebab(str) {
  return str.replace(/([A-Z])/g, '-$1').toLowerCase();
}

function inlineStyle(comp) {
  var s = {};
  if (comp.style) Object.assign(s, comp.style);

  s.position = 'absolute';
  s.left = comp.x != null ? comp.x : '0';
  s.top = comp.y != null ? comp.y : '0';
  if (comp.width != null && comp.width !== 'auto') s.width = comp.width;
  if (comp.height != null && comp.height !== 'auto') s.height = comp.height;

  return Object.keys(s).map(function (k) {
    return kebab(k) + ': ' + s[k];
  }).join('; ');
}

function renderChildren(comp, charts) {
  return (comp.children || []).map(function (c) {
    if (typeof c === 'string') return esc(c);
    return render(c, charts);
  }).join('\n');
}

function render(comp, charts) {
  if (!comp || typeof comp !== 'object') return '';

  var t = comp.type || 'text';
  var s = inlineStyle(comp);

  if (t === 'image') return renderImage(comp, s);
  if (t === 'table') return renderTable(comp, s);
  if (t === 'chart') return renderChart(comp, s, charts);

  var inner = renderChildren(comp, charts);
  var tag = (t === 'title' || t === 'subtitle') ? 'div' : 'div';

  var extra = '';
  if (t === 'title') extra = 'font-weight: ' + ((comp.style && comp.style.fontWeight) || 'bold') + ';';
  else if (t === 'subtitle') extra = 'font-weight: ' + ((comp.style && comp.style.fontWeight) || '600') + ';';

  return '<div id="' + comp.id + '" style="' + s + '; ' + extra + '">' + inner + '</div>';
}

function renderImage(comp, style) {
  var src = textOf(comp).trim();
  if (src && /^https?:\/\//.test(src)) {
    return '<img id="' + comp.id + '" src="' + esc(src) + '" style="' + style + '; object-fit: contain" />';
  }
  return '<div id="' + comp.id + '" style="' + style + '; display: flex; align-items: center; justify-content: center; color: #94a3b8; font-size: 14px; background: #f1f5f9; border: 1px dashed #94a3b8">Sin imagen</div>';
}

function renderTable(comp, style) {
  if (comp.tableLayout === 'pairs') {
    return renderPairsTable(comp, style);
  }

  var cols = comp.columns || [];
  var n = cols.length || 1;

  var thead = '';
  if (cols.length) {
    var hdrs = cols.map(function (c) {
      return '<th style="padding:6px 8px; text-align:left; border-bottom:2px solid #cbd5e1; font-weight:600">' + esc(c) + '</th>';
    }).join('');
    thead = '<thead><tr>' + hdrs + '</tr></thead>';
  }

  var rows = (comp.children || []).map(function (child) {
    var txt = typeof child === 'string' ? child : textOf(child);
    return '<tr style="border-bottom: 1px solid #f1f5f9"><td colspan="' + n + '" style="padding:6px 8px">' + esc(txt) + '</td></tr>';
  }).join('');

  return '<table id="' + comp.id + '" style="' + style + '; border-collapse: collapse; table-layout: fixed">' + thead + '<tbody>' + rows + '</tbody></table>';
}

function renderPairsTable(comp, style) {
  var ppRow = comp.pairsPerRow || 2;
  var totalCols = ppRow * 2;
  var colWidth = (100 / totalCols).toFixed(2) + '%';
  var separator = comp.pairSeparator || ': ';

  var pairs = [];
  (comp.children || []).forEach(function (child) {
    var txt = typeof child === 'string' ? child : textOf(child);
    var idx = txt.indexOf(separator);
    if (idx > -1) {
      pairs.push({
        attr: txt.substring(0, idx).trim(),
        value: txt.substring(idx + separator.length).trim()
      });
    } else {
      pairs.push({ attr: txt, value: '' });
    }
  });

  var rows = '';
  for (var i = 0; i < pairs.length; i += ppRow) {
    var cells = '';
    for (var j = 0; j < ppRow; j++) {
      var p = pairs[i + j];
      if (p) {
        cells += '<td style="padding:4px 6px; font-weight:600; color:#475569; width:' + colWidth + '; white-space:nowrap">' + esc(p.attr) + '</td>';
        cells += '<td style="padding:4px 6px; width:' + colWidth + '">' + esc(p.value) + '</td>';
      } else {
        cells += '<td style="padding:4px 6px; width:' + colWidth + '"></td>';
        cells += '<td style="padding:4px 6px; width:' + colWidth + '"></td>';
      }
    }
    rows += '<tr style="border-bottom: 1px solid #f1f5f9">' + cells + '</tr>';
  }

  return '<table id="' + comp.id + '" style="' + style + '; border-collapse: collapse; table-layout: fixed; width:100%">' + '<tbody>' + rows + '</tbody></table>';
}

function renderChart(comp, style, charts) {
  charts.push({
    id: comp.id,
    type: comp.chartType || 'line',
    series: comp.series || []
  });
  return '<div id="' + comp.id + '-wrapper" style="' + style + '"><canvas id="' + comp.id + '" style="width:100%;height:100%"></canvas></div>';
}

function buildPages(doc, charts) {
  var pages = [];

  if (doc.pages && Array.isArray(doc.pages)) {
    doc.pages.forEach(function (pg) {
      var inner = (pg.components || []).map(function (c) { return render(c, charts); }).join('\n');
      pages.push({ w: pg.width || '1200px', h: pg.height || '1600px', content: inner });
    });
  } else if (doc.components && Array.isArray(doc.components)) {
    var pg = doc.page || {};
    var inner = doc.components.map(function (c) { return render(c, charts); }).join('\n');
    pages.push({ w: pg.width || '1200px', h: pg.height || '1600px', content: inner });
  }

  return pages;
}

function buildChartScripts(charts) {
  if (!charts.length) return '';

  var blocks = charts.map(function (ch) {
    var id = JSON.stringify(ch.id);
    var type = JSON.stringify(ch.type);
    var series = JSON.stringify(ch.series);
    return '(function(){var c=document.getElementById(' + id + ');if(!c)return;' +
      'var s=' + series + ';' +
      'new Chart(c,{type:' + type + ',data:{' +
      'labels:(s[0]&&s[0].data||[]).map(function(d){return d.x}),' +
      'datasets:s.map(function(ds){return{' +
      'label:ds.name,' +
      'data:(ds.data||[]).map(function(dd){return dd.y}),' +
      'borderColor:ds.color||"#0f766e",' +
      'backgroundColor:ds.fill||"rgba(15,118,110,0.1)",' +
      'fill:false,tension:0.3,pointRadius:0,borderWidth:2' +
      '}})' +
      '},options:{responsive:true,maintainAspectRatio:false,animation:false,' +
      'plugins:{legend:{labels:{boxWidth:12,font:{size:10}}}},scales:{' +
      'x:{ticks:{maxTicksLimit:12,font:{size:9}},grid:{display:false}},' +
      'y:{ticks:{font:{size:9}},grid:{color:"#f1f5f9"}}}}});' +
      'c.parentElement.setAttribute("data-chart-ready","true");})();';
  }).join('\n');

  return '<script>window.addEventListener("DOMContentLoaded",function(){' + blocks + '});</script>';
}

function buildHtml(doc) {
  if (!doc) return null;

  var charts = [];
  var pages = buildPages(doc, charts);
  if (!pages.length) return null;

  var pageDivs = pages.map(function (pg, i) {
    var last = i === pages.length - 1;
    var pb = last ? '' : 'page-break-after: always;';
    return '<div class="pdf-page" style="width:' + pg.w + ';height:' + pg.h + ';position:relative;overflow:hidden;' + pb + ' margin:0 auto;background:#fff">' + pg.content + '</div>';
  }).join('\n');

  var scripts = buildChartScripts(charts);

  return '<!DOCTYPE html>\n<html lang="es">\n<head>\n<meta charset="UTF-8">\n<style>\n' +
    '*,*::before,*::after{box-sizing:border-box;}\n' +
    'html,body{margin:0;padding:0;background:#fff;font-family:"Helvetica Neue",Arial,sans-serif;-webkit-print-color-adjust:exact;print-color-adjust:exact;}\n' +
    '.pdf-page{page-break-after:always;position:relative;background:#fff;}\n' +
    '.pdf-page:last-child{page-break-after:auto;}\n' +
    '@media print{.pdf-page{page-break-after:always;}.pdf-page:last-child{page-break-after:auto;}}\n' +
    '</style>\n' +
    '<script src="https://cdn.jsdelivr.net/npm/chart.js@4.4.0/dist/chart.umd.min.js"></script>\n' +
    '</head>\n<body>\n' + pageDivs + '\n' + scripts + '\n</body>\n</html>';
}

module.exports = { buildHtml };
