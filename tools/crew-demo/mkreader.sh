# Regenerates crew-demo/reader.js from the main app (../index.html). Needs gen.mjs (acorn closure extractor) next to it; run from that folder. Not served to phones.
set -e
node gen.mjs ../tjl-photo-recovery/index.html /tmp/reader-raw.js "showToast,render,saveJobs,state,K" "msScanImage,msReviewModel,MS_DEFS,MS_P,msNormalize,rbNormSteps,rbReviewModel,msRowText" 2>/tmp/gen.log
python3 - <<'PY'
import re
s=open('/tmp/reader-raw.js').read()
a="    // v2.9.2: AI reader (Settings → Screen reading) gets the photo first; a failure or \"not a machine screen\" → the phone reader below\n"
i=s.index(a); j=s.index("  }).then(function(im){\n    if(screenRes) return im;", i)
s=s[:i]+"    return im;   // crew demo: phone (OCR) reader only — the AI reader is not part of the crew app\n"+s[j:]
assert 'aiRead' not in s and 'aiReady' not in s, 'AI refs remain'
for bad in ['anthropic','x-api-key','AIza','localStorage','indexedDB','tjl2.']:
    assert bad.lower() not in s.lower(), bad
head='''/* Tooling Job Log — crew demo: on-phone screen reader (TMC 250E LCD, Yizumi-HPM, Engel robot QuickEditor, paper machine-settings sheet).
   GENERATED from ../index.html (v2.9.10) by copying only the reader functions it needs. Do not edit by hand — regenerate.
   The AI (Anthropic) reader is NOT included and no API key is used. Nothing here reads or writes the main app's jobs or photos.
   OCR engines load from the same pinned CDN files as the main app (tesseract.js 5.1.1, onnxruntime-web 1.20.1 + PP-OCRv4 models). */
(function(){
"use strict";
var state = {scanTarget:null, scanCancelled:false};
function showToast(){}
'''
tail='''
function scanFiles(files, job, prog){
  var pages=[], unknown=[], i=0;
  function next(){
    if(i>=files.length) return Promise.resolve();
    var f=files[i++], label=f.name||("Photo "+i);
    if(prog) prog("Photo "+i+" of "+files.length+": reading…", 0);
    return msScanImage(f, label, function(t, pc){ if(prog && t) prog("Photo "+i+" of "+files.length+": "+t, pc); }).then(function(r){
      if(r && r.ms) pages.push(r); else unknown.push(label);
    }, function(e){ console.warn("scan failed", e); unknown.push(label); }).then(next);
  }
  return next().then(function(){
    var M = pages.length? msReviewModel(pages.map(function(p){ return p.ms; }), job) : null;
    return {model:M, unknown:unknown, pages:pages.map(function(p){ return {label:p.label, kind:p.kind}; })};
  });
}
window.TJLReader = {scan:scanFiles, tessWorker:tessWorker, ppOcr:ppOcr, ppTessBox:ppTessBox, MS_DEFS:MS_DEFS, MS_P:MS_P, msNormalize:msNormalize, rbNormSteps:rbNormSteps, msRowText:msRowText, RB_AX:RB_AX};
})();
'''
open('/workspace/tjl-photo-recovery/crew-demo/reader.js','w').write(head+s+tail)
print(len(head+s+tail))
PY
node -e "global.window={};global.document={};require('/workspace/tjl-photo-recovery/crew-demo/reader.js');console.log(Object.keys(window.TJLReader), window.TJLReader.MS_DEFS.length)"
