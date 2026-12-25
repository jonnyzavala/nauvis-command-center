import UIKit
import WebKit

final class BrowserViewController: UIViewController, WKNavigationDelegate, WKUIDelegate, WKDownloadDelegate {
    private static let host = "jonnyzavala.github.io"
    private static let rootPath = "/nauvis-command-center/"
    private static let home = URL(string: "https://\(host)\(rootPath)")!
    private static let bridgeName = "constructionHaptics"
    private var webView: WKWebView!
    private let selection = UISelectionFeedbackGenerator()
    private let group = UIImpactFeedbackGenerator(style: .light)
    private let completion = UINotificationFeedbackGenerator()
    private var lastTick: TimeInterval = -.infinity
    private var lastReward: TimeInterval = -.infinity
    private var downloads: [ObjectIdentifier: URL] = [:]

    private lazy var retryPanel: UIStackView = {
        let message = UILabel()
        message.text = "Command Center couldn’t load. Check your connection and try again."
        message.numberOfLines = 0
        message.textAlignment = .center
        message.textColor = .white
        let retry = UIButton(type: .system)
        retry.configuration = .filled()
        retry.setTitle("Retry", for: .normal)
        retry.addAction(UIAction { [weak self] _ in self?.loadHome() }, for: .touchUpInside)
        let stack = UIStackView(arrangedSubviews: [message, retry])
        stack.axis = .vertical
        stack.alignment = .center
        stack.spacing = 14
        stack.translatesAutoresizingMaskIntoConstraints = false
        stack.isHidden = true
        return stack
    }()

    override var preferredStatusBarStyle: UIStatusBarStyle { .lightContent }

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = UIColor(red: 0.055, green: 0.087, blue: 0.133, alpha: 1)
        let configuration = WKWebViewConfiguration()
        configuration.websiteDataStore = .default()
        configuration.limitsNavigationsToAppBoundDomains = true
        let controller = configuration.userContentController
        if let url = Bundle.main.url(forResource: "ConstructionHaptics", withExtension: "js"),
           let script = try? String(contentsOf: url, encoding: .utf8) {
            controller.add(ScriptHandler(owner: self), name: Self.bridgeName)
            controller.addUserScript(WKUserScript(source: script, injectionTime: .atDocumentEnd, forMainFrameOnly: true))
        }

        webView = WKWebView(frame: .zero, configuration: configuration)
        webView.navigationDelegate = self
        webView.uiDelegate = self
        webView.isOpaque = false
        webView.backgroundColor = view.backgroundColor
        webView.scrollView.contentInsetAdjustmentBehavior = .never
        webView.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(webView)
        view.addSubview(retryPanel)
        let safe = view.safeAreaLayoutGuide
        NSLayoutConstraint.activate([
            webView.topAnchor.constraint(equalTo: safe.topAnchor),
            webView.bottomAnchor.constraint(equalTo: safe.bottomAnchor),
            webView.leadingAnchor.constraint(equalTo: safe.leadingAnchor),
            webView.trailingAnchor.constraint(equalTo: safe.trailingAnchor),
            retryPanel.centerYAnchor.constraint(equalTo: safe.centerYAnchor),
            retryPanel.leadingAnchor.constraint(equalTo: safe.leadingAnchor, constant: 24),
            retryPanel.trailingAnchor.constraint(equalTo: safe.trailingAnchor, constant: -24)
        ])
        loadHome()
    }

    private func loadHome() {
        retryPanel.isHidden = true
        webView.isHidden = false
        webView.load(URLRequest(url: Self.home))
    }

    private static func isAppDocument(_ url: URL?) -> Bool {
        guard let url, url.scheme == "https", url.host == host,
              url.port == nil || url.port == 443, url.user == nil, url.password == nil else { return false }
        let path = URLComponents(url: url, resolvingAgainstBaseURL: false)?.percentEncodedPath
        return path == rootPath || path == rootPath + "index.html"
    }

    private static func isAppBlob(_ url: URL) -> Bool {
        url.scheme == "blob" && url.absoluteString.hasPrefix("blob:https://\(host)/")
    }

    fileprivate func receive(_ message: WKScriptMessage) {
        guard message.name == Self.bridgeName,
              message.webView === webView,
              message.frameInfo.isMainFrame,
              Self.isAppDocument(message.frameInfo.request.url),
              Self.isAppDocument(webView.url),
              view.window?.windowScene?.activationState == .foregroundActive,
              UserDefaults.standard.object(forKey: "constructionHapticsEnabled") as? Bool ?? true,
              let kind = message.body as? String else { return }

        let now = ProcessInfo.processInfo.systemUptime
        switch kind {
        case "selection":
            guard now - lastTick >= 0.045, now - lastReward >= 0.16 else { return }
            lastTick = now
            selection.selectionChanged()
            selection.prepare()
        case "groupComplete", "projectComplete":
            guard now - lastReward >= 0.23 else { return }
            lastReward = now
            if kind == "projectComplete" { completion.notificationOccurred(.success) }
            else { group.impactOccurred() }
        default:
            break
        }
    }

    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        guard let url = action.request.url else { decisionHandler(.cancel); return }
        let fromApp = action.sourceFrame.isMainFrame && Self.isAppDocument(action.sourceFrame.request.url)
        if action.shouldPerformDownload && fromApp && Self.isAppBlob(url) {
            decisionHandler(.download)
        } else if action.targetFrame?.isMainFrame == true && Self.isAppDocument(url) {
            decisionHandler(.allow)
        } else {
            decisionHandler(.cancel)
            if fromApp && action.navigationType == .linkActivated && ["https", "http"].contains(url.scheme ?? "") {
                UIApplication.shared.open(url)
            }
        }
    }

    func webView(_ webView: WKWebView, decidePolicyFor response: WKNavigationResponse, decisionHandler: @escaping (WKNavigationResponsePolicy) -> Void) {
        decisionHandler(response.isForMainFrame && Self.isAppDocument(response.response.url) ? .allow : .cancel)
    }

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        retryPanel.isHidden = true
        webView.isHidden = false
    }

    func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
        showLoadError(error)
    }

    func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) {
        showLoadError(error)
    }

    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        webView.isHidden = true
        retryPanel.isHidden = false
    }

    private func showLoadError(_ error: Error) {
        let failure = error as NSError
        guard failure.domain != NSURLErrorDomain || failure.code != NSURLErrorCancelled else { return }
        webView.isHidden = true
        retryPanel.isHidden = false
    }

    func webView(_ webView: WKWebView, navigationAction: WKNavigationAction, didBecome download: WKDownload) {
        download.delegate = self
    }

    func download(_ download: WKDownload, decideDestinationUsing response: URLResponse, suggestedFilename: String, completionHandler: @escaping (URL?) -> Void) {
        let leaf = URL(fileURLWithPath: suggestedFilename).lastPathComponent
        let name = ["", ".", "..", "/"].contains(leaf) ? "Command Center export" : leaf
        let folder = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString, isDirectory: true)
        do {
            try FileManager.default.createDirectory(at: folder, withIntermediateDirectories: false)
            let file = folder.appendingPathComponent(name)
            downloads[ObjectIdentifier(download)] = file
            completionHandler(file)
        } catch {
            completionHandler(nil)
        }
    }

    func downloadDidFinish(_ download: WKDownload) {
        guard let file = downloads.removeValue(forKey: ObjectIdentifier(download)) else { return }
        let share = UIActivityViewController(activityItems: [file], applicationActivities: nil)
        share.popoverPresentationController?.sourceView = view
        share.popoverPresentationController?.sourceRect = CGRect(x: view.bounds.midX, y: view.bounds.midY, width: 1, height: 1)
        share.completionWithItemsHandler = { _, _, _, _ in Self.removeDownload(file) }
        guard presentedViewController == nil else { Self.removeDownload(file); return }
        present(share, animated: true)
    }

    func download(_ download: WKDownload, didFailWithError error: Error, resumeData: Data?) {
        if let file = downloads.removeValue(forKey: ObjectIdentifier(download)) { Self.removeDownload(file) }
    }

    private static func removeDownload(_ file: URL) {
        try? FileManager.default.removeItem(at: file.deletingLastPathComponent())
    }

    private func canPresent(_ frame: WKFrameInfo) -> Bool {
        frame.isMainFrame && Self.isAppDocument(frame.request.url) && presentedViewController == nil
    }

    func webView(_ webView: WKWebView, runJavaScriptAlertPanelWithMessage message: String, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping () -> Void) {
        guard canPresent(frame) else { completionHandler(); return }
        let alert = UIAlertController(title: "Command Center", message: message, preferredStyle: .alert)
        alert.addAction(UIAlertAction(title: "OK", style: .default) { _ in completionHandler() })
        present(alert, animated: true)
    }

    func webView(_ webView: WKWebView, runJavaScriptConfirmPanelWithMessage message: String, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping (Bool) -> Void) {
        guard canPresent(frame) else { completionHandler(false); return }
        let alert = UIAlertController(title: "Command Center", message: message, preferredStyle: .alert)
        alert.addAction(UIAlertAction(title: "Cancel", style: .cancel) { _ in completionHandler(false) })
        alert.addAction(UIAlertAction(title: "OK", style: .default) { _ in completionHandler(true) })
        present(alert, animated: true)
    }

    func webView(_ webView: WKWebView, runJavaScriptTextInputPanelWithPrompt prompt: String, defaultText: String?, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping (String?) -> Void) {
        guard canPresent(frame) else { completionHandler(nil); return }
        let alert = UIAlertController(title: "Command Center", message: prompt, preferredStyle: .alert)
        alert.addTextField { $0.text = defaultText }
        alert.addAction(UIAlertAction(title: "Cancel", style: .cancel) { _ in completionHandler(nil) })
        alert.addAction(UIAlertAction(title: "OK", style: .default) { [weak alert] _ in completionHandler(alert?.textFields?.first?.text) })
        present(alert, animated: true)
    }
}

private final class ScriptHandler: NSObject, WKScriptMessageHandler {
    weak var owner: BrowserViewController?

    init(owner: BrowserViewController) {
        self.owner = owner
    }

    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
        owner?.receive(message)
    }
}
