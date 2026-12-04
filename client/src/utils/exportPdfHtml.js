export function buildResumePdfHtml(previewElement) {
  const origin = window.location.origin;
  let cssText = '';

  for (const sheet of Array.from(document.styleSheets)) {
    try {
      const rules = Array.from(sheet.cssRules || []);
      for (const rule of rules) {
        let text = rule.cssText;
        // Resolve relative /assets/... or /node_modules/... font URLs to absolute origin URLs
        text = text.replace(/url\(["']?(\/[^"')]+)["']?\)/g, `url("${origin}$1")`);
        cssText += text + '\n';
      }
    } catch {
      // Ignore cross-origin stylesheets
    }
  }

  const clone = previewElement.cloneNode(true);
  clone.querySelectorAll('[data-export-ignore="true"]').forEach((el) => el.remove());

  return `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <style>
    ${cssText}
    @page { size: A4; margin: 0; }
    html, body {
      margin: 0;
      padding: 0;
      background: #ffffff;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    #resume-preview-sheet {
      box-shadow: none !important;
      margin: 0 !important;
      transform: none !important;
      width: 210mm !important;
      min-height: 297mm !important;
    }
  </style>
</head>
<body>
  ${clone.outerHTML}
</body>
</html>`;
}
