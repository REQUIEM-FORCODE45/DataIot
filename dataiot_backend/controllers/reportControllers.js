const puppeteer = require('puppeteer');
const { buildHtml } = require('../helpers/reportHtmlBuilder');

const generateReport = async (req, res) => {
  const { document } = req.body;

  if (!document) {
    return res.status(400).json({ error: 'El campo document es requerido' });
  }

  if (!document.page && !document.pages) {
    return res.status(400).json({ error: 'El documento debe contener page y components, o pages' });
  }

  let browser;

  try {
    const html = buildHtml(document);
    if (!html) {
      return res.status(400).json({ error: 'No se pudo construir el HTML del documento' });
    }

    let pageWidth = (document.page && document.page.width) || '1200px';
    let pageHeight = (document.page && document.page.height) || '1600px';

    if (document.pages && document.pages.length) {
      pageWidth = document.pages[0].width || pageWidth;
      pageHeight = document.pages[0].height || pageHeight;
    }

    const vpW = parseInt(pageWidth, 10) || 1200;
    const vpH = parseInt(pageHeight, 10) || 1600;

    var execPath = process.env.PUPPETEER_EXECUTABLE_PATH;
    if (execPath) {
      var fs = require('fs');
      console.log('PUPPETEER_EXECUTABLE_PATH:', execPath, 'existe:', fs.existsSync(execPath));
    }

    browser = await puppeteer.launch({
      headless: 'new',
      dumpio: true,
      executablePath: '/usr/bin/google-chrome',
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
        '--disable-gpu',
        '--disable-extensions',
        '--disable-background-timer-throttling',
        '--disable-backgrounding-occluded-windows'
      ]
    });

    const page = await browser.newPage();
    await page.setViewport({ width: vpW, height: vpH, deviceScaleFactor: 2 });

    await page.setContent(html, {
      waitUntil: 'networkidle0',
      timeout: 30000
    });

    const hasCharts = /<canvas[^>]*id="/.test(html);
    if (hasCharts) {
      try {
        await page.waitForFunction(function () {
          var wrappers = document.querySelectorAll('[data-chart-ready]');
          var canvases = document.querySelectorAll('canvas');
          if (canvases.length === 0) return true;
          return wrappers.length >= canvases.length;
        }, { timeout: 15000 });
      } catch (e) {
        console.warn('Advertencia: algunos charts no se renderizaron:', e.message);
      }
      await new Promise(function (r) { return setTimeout(r, 500); });
    }

    var pdfOptions = {
      width: pageWidth,
      printBackground: true,
      margin: { top: '0px', right: '0px', bottom: '0px', left: '0px' }
    };

    var isMultiPage = document.pages && document.pages.length > 1;
    if (!isMultiPage) {
      pdfOptions.height = pageHeight;
    }

    const pdfBuffer = await page.pdf(pdfOptions);

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'inline; filename="reporte.pdf"');
    res.setHeader('Content-Length', pdfBuffer.length);
    res.end(pdfBuffer);

  } catch (error) {
    console.error('Error generando PDF:', error);
    if (!res.headersSent) {
      res.status(500).json({ error: 'Error al generar el PDF: ' + error.message });
    }
  } finally {
    if (browser) {
      await browser.close().catch(function () {});
    }
  }
};

module.exports = { generateReport };
