// La pagina del gioco dentro l'app. Il gioco è un solo file, index.html, lo stesso del sito: qui gli si dà quello che nel browser di un iPhone manca
// (vibrazione, schermo sempre acceso, salvataggi al sicuro, suono dal primo istante).
import SwiftUI
import WebKit

struct Gioco: UIViewRepresentable {
    func makeCoordinator() -> Ponte { Ponte() }

    func makeUIView(context: Context) -> WKWebView {
        let ponte = context.coordinator
        let conf = WKWebViewConfiguration()
        conf.allowsInlineMediaPlayback = true
        conf.mediaTypesRequiringUserActionForPlayback = []
        conf.setURLSchemeHandler(ponte, forURLScheme: Ponte.schema)
        conf.userContentController.addUserScript(WKUserScript(source: ponte.preparazione(), injectionTime: .atDocumentStart, forMainFrameOnly: true))
        conf.userContentController.add(ponte, name: "app")

        let vista = WKWebView(frame: .zero, configuration: conf)
        vista.navigationDelegate = ponte
        vista.isOpaque = false
        vista.backgroundColor = UIColor(named: "Sfondo")
        vista.scrollView.backgroundColor = UIColor(named: "Sfondo")
        vista.scrollView.isScrollEnabled = false
        vista.scrollView.bounces = false
        vista.scrollView.contentInsetAdjustmentBehavior = .never
        vista.allowsLinkPreview = false
        #if DEBUG
        vista.isInspectable = true   // da Safari sul Mac: menu Sviluppo
        #endif
        vista.load(URLRequest(url: Ponte.inizio))
        return vista
    }

    func updateUIView(_ vista: WKWebView, context: Context) {}
}

/// Quello che passa fra il gioco e il telefono.
@MainActor
final class Ponte: NSObject, WKURLSchemeHandler, WKScriptMessageHandler, WKNavigationDelegate {
    static let schema = "ruggine"
    static let inizio = URL(string: "ruggine://gioco/index.html")!
    private let vibrazione = Vibrazione()
    private var cadute: [Date] = []

    /// Corre prima del gioco. I salvataggi stanno anche nell'app: iOS può svuotare la memoria di una pagina, non questa.
    /// leggero: la pagina è caduta due volte di fila per poca memoria, si riparte in qualità Bassa e senza filmato.
    func preparazione(leggero: Bool = false) -> String {
        var salvati: [String: String] = [:]
        for (chiave, valore) in UserDefaults.standard.dictionaryRepresentation() where chiave.hasPrefix("ruggine.") {
            if let testo = valore as? String { salvati[chiave] = testo }
        }
        let dati = (try? JSONSerialization.data(withJSONObject: salvati)) ?? Data("{}".utf8)
        let json = String(decoding: dati, as: UTF8.self)
        // la scelta della lingua, alla prima apertura, parte da quella del telefono
        let lingue = String(decoding: (try? JSONSerialization.data(withJSONObject: Locale.preferredLanguages)) ?? Data("[]".utf8), as: UTF8.self)
        return """
        (() => {
          window.__app = 'ios'; window.__lingue_telefono = \(lingue);
          const manda = m => window.webkit.messageHandlers.app.postMessage(m), S = \(json);
          try {
            for (const k in S) if (localStorage.getItem(k) === null) localStorage.setItem(k, S[k]);
            if (\(leggero)) for (const [k, v] of [['ruggine.impostazioni', { qualita: 0 }], ['ruggine.garage', { storia: true }]]) localStorage.setItem(k, JSON.stringify({ ...JSON.parse(localStorage.getItem(k) || '{}'), ...v }));
          } catch (e) {}
          const metti = Storage.prototype.setItem;
          Storage.prototype.setItem = function (k, v) { metti.call(this, k, v); if (this === window.localStorage && String(k).startsWith('ruggine.')) manda({ cosa: 'salva', k: String(k), v: String(v) }); };
          Object.defineProperty(navigator, 'vibrate', { configurable: true, value: q => { manda({ cosa: 'vibra', ms: [].concat(q).map(Number) }); return true; } });
          Object.defineProperty(navigator, 'wakeLock', { configurable: true, value: { request: async () => {
            manda({ cosa: 'veglia', si: true }); const e = new EventTarget();
            e.release = async () => { manda({ cosa: 'veglia', si: false }); e.dispatchEvent(new Event('release')); }; return e; } } });
        })();
        """
    }

    // MARK: il gioco chiede qualcosa al telefono
    func userContentController(_ controller: WKUserContentController, didReceive messaggio: WKScriptMessage) {
        guard let m = messaggio.body as? [String: Any], let cosa = m["cosa"] as? String else { return }
        switch cosa {
        case "vibra":
            vibrazione.fai((m["ms"] as? [Double]) ?? [])
        case "salva":
            if let chiave = m["k"] as? String, chiave.hasPrefix("ruggine."), let valore = m["v"] as? String { UserDefaults.standard.set(valore, forKey: chiave) }
        case "veglia":
            UIApplication.shared.isIdleTimerDisabled = (m["si"] as? Bool) ?? false
        default:
            break
        }
    }

    // MARK: la pagina arriva dall'app, non da internet
    func webView(_ webView: WKWebView, start task: WKURLSchemeTask) {
        guard let url = task.request.url, ["", "/", "/index.html"].contains(url.path),
              let file = Bundle.main.url(forResource: "index", withExtension: "html"), let dati = try? Data(contentsOf: file),
              let risposta = HTTPURLResponse(url: url, statusCode: 200, httpVersion: "HTTP/1.1", headerFields: ["Content-Type": "text/html; charset=utf-8", "Content-Length": String(dati.count)])
        else { task.didFailWithError(URLError(.fileDoesNotExist)); return }
        task.didReceive(risposta)
        task.didReceive(dati)
        task.didFinish()
    }

    func webView(_ webView: WKWebView, stop task: WKURLSchemeTask) {}

    // MARK: niente esce dal gioco, e se iOS chiude la pagina per fare spazio la si riapre
    func webView(_ webView: WKWebView, decidePolicyFor azione: WKNavigationAction) async -> WKNavigationActionPolicy {
        let schema = azione.request.url?.scheme
        return schema == Ponte.schema || schema == "about" ? .allow : .cancel
    }

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        webView.becomeFirstResponder()   // la tastiera arriva subito al gioco, senza aspettare un tocco
    }

    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        let ora = Date()
        cadute = cadute.filter { ora.timeIntervalSince($0) < 90 } + [ora]
        if cadute.count > 1 {
            let mani = webView.configuration.userContentController
            mani.removeAllUserScripts()
            mani.addUserScript(WKUserScript(source: preparazione(leggero: true), injectionTime: .atDocumentStart, forMainFrameOnly: true))
        }
        webView.load(URLRequest(url: Ponte.inizio))
    }
}
