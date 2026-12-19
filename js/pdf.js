import * as pdfjs from '../pdf.min.mjs';
window.pdfjs=pdfjs;
pdfjs.GlobalWorkerOptions.workerSrc='./pdf.worker.min.mjs';
