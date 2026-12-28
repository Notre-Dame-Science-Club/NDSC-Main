import * as pdf from "./pdfjs-5.4.624/pdf.min.mjs"
pdf.GlobalWorkerOptions.workerSrc = "/pdfjs-5.4.624/pdf.worker.min.mjs"
window.ndscPDF = pdf
