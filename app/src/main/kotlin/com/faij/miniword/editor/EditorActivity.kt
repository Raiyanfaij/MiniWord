package com.faij.miniword.editor

import android.annotation.SuppressLint
import android.content.Intent
import android.net.Uri
import android.os.Bundle
import android.print.PrintAttributes
import android.print.PrintDocumentAdapter
import android.print.PrintManager
import android.webkit.JavascriptInterface
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.Toast
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.updatePadding
import com.faij.miniword.databinding.ActivityEditorBinding
import java.io.File
import kotlin.math.roundToInt

class EditorActivity : AppCompatActivity() {

    private var _binding: ActivityEditorBinding? = null
    private val binding: ActivityEditorBinding
        get() = checkNotNull(_binding) { "Activity has been destroyed" }

    private var fileCallback: ValueCallback<Array<Uri>>? = null
    private var pendingText: String? = null
    private val project: File by lazy {
        val name = intent.getStringExtra("file") ?: "doc_${System.currentTimeMillis()}.pwdoc"
        intent.putExtra("file", name)
        File(Projects.dir(this), File(name).name)
    }

    private val openFile =
        registerForActivityResult(ActivityResultContracts.StartActivityForResult()) {
            fileCallback?.onReceiveValue(
                WebChromeClient.FileChooserParams.parseResult(it.resultCode, it.data)
            )
            fileCallback = null
        }

    private val saveFile =
        registerForActivityResult(ActivityResultContracts.StartActivityForResult()) {
            val uri = it.data?.data
            val text = pendingText
            pendingText = null
            if (it.resultCode == RESULT_OK && uri != null && text != null) {
                val ok = runCatching {
                    contentResolver.openOutputStream(uri, "wt")!!.use { out ->
                        out.write(text.toByteArray())
                    }
                }.isSuccess
                toast(if (ok) "সেভ হয়েছে" else "সেভ করা যায়নি")
            }
        }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        _binding = ActivityEditorBinding.inflate(layoutInflater)
        setContentView(binding.root)
        supportActionBar?.hide()

        savedInstanceState?.getString("file")?.let { intent.putExtra("file", it) }
        val incoming = intent.data
        if (intent.action == Intent.ACTION_VIEW && incoming != null && !intent.hasExtra("file")) {
            val imported = runCatching { Projects.import(this, incoming) }.getOrNull()
            if (imported == null) {
                toast("ফাইলটি খোলা যায়নি")
                finish()
                return
            }
            intent.putExtra("file", imported.name)
        }

        // keep the toolbar above the keyboard and system bars
        ViewCompat.setOnApplyWindowInsetsListener(binding.root) { v, insets ->
            val b = insets.getInsets(
                WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.ime()
            )
            v.updatePadding(b.left, b.top, b.right, b.bottom)
            WindowInsetsCompat.CONSUMED
        }

        binding.webView.apply {
            settings.javaScriptEnabled = true
            settings.domStorageEnabled = true
            settings.allowFileAccess = true
            addJavascriptInterface(Bridge(), "Android")
            webViewClient = object : WebViewClient() {
                // never let outside pages load where the Android bridge is exposed
                override fun shouldOverrideUrlLoading(
                    view: WebView, request: android.webkit.WebResourceRequest
                ) = true

                // fonts are served from a made-up host so bundled and added ones load alike
                override fun shouldInterceptRequest(
                    view: WebView, request: android.webkit.WebResourceRequest
                ): android.webkit.WebResourceResponse? {
                    if (request.url.host != "appfonts.local") return null
                    val name = request.url.lastPathSegment ?: return null
                    val stream = runCatching { Fonts.open(this@EditorActivity, name) }.getOrNull()
                        ?: return null
                    return android.webkit.WebResourceResponse(
                        "font/ttf", null, 200, "OK",
                        mapOf("Access-Control-Allow-Origin" to "*"), stream
                    )
                }
            }
            webChromeClient = object : WebChromeClient() {
                // our own dialogs, without the "page at file:// says" title
                override fun onJsAlert(
                    view: WebView, url: String, message: String, result: android.webkit.JsResult
                ) = ask(message, null, { result.confirm() }, null)

                override fun onJsConfirm(
                    view: WebView, url: String, message: String, result: android.webkit.JsResult
                ) = ask(message, null, { result.confirm() }, { result.cancel() })

                override fun onJsPrompt(
                    view: WebView, url: String, message: String, defaultValue: String?,
                    result: android.webkit.JsPromptResult
                ): Boolean {
                    val input = android.widget.EditText(this@EditorActivity)
                    input.setText(defaultValue)
                    return ask(message, input, { result.confirm(input.text.toString()) }, { result.cancel() })
                }

                override fun onShowFileChooser(
                    view: WebView,
                    callback: ValueCallback<Array<Uri>>,
                    params: WebChromeClient.FileChooserParams
                ): Boolean {
                    fileCallback?.onReceiveValue(null)
                    fileCallback = callback
                    val image = params.acceptTypes.any { it.startsWith("image") }
                    val intent = Intent(Intent.ACTION_GET_CONTENT)
                        .addCategory(Intent.CATEGORY_OPENABLE)
                        .setType(if (image) "image/*" else "*/*")
                    openFile.launch(intent)
                    return true
                }
            }
            loadUrl("file:///android_asset/pagewriter/index.html")
        }
    }

    inner class Bridge {
        @JavascriptInterface
        fun fonts(): String = org.json.JSONArray(Fonts.list(this@EditorActivity)).toString()

        @JavascriptInterface
        fun load(): String = if (project.exists()) project.readText() else ""

        @JavascriptInterface
        fun autosave(json: String) = Projects.write(project, json)

        @JavascriptInterface
        fun save(name: String, type: String, text: String) = runOnUiThread {
            pendingText = text
            saveFile.launch(
                Intent(Intent.ACTION_CREATE_DOCUMENT)
                    .addCategory(Intent.CATEGORY_OPENABLE)
                    .setType(type)
                    .putExtra(Intent.EXTRA_TITLE, name)
            )
        }

        // sizes and margins arrive in millimetres
        @JavascriptInterface
        fun print(name: String, w: Double, h: Double, l: Double, t: Double, r: Double, b: Double) =
            runOnUiThread {
                fun mils(mm: Double) = (mm / 25.4 * 1000).roundToInt()
                val known = when (minOf(w, h).roundToInt() to maxOf(w, h).roundToInt()) {
                    210 to 297 -> PrintAttributes.MediaSize.ISO_A4
                    148 to 210 -> PrintAttributes.MediaSize.ISO_A5
                    216 to 356 -> PrintAttributes.MediaSize.NA_LEGAL
                    216 to 279 -> PrintAttributes.MediaSize.NA_LETTER
                    else -> PrintAttributes.MediaSize.ISO_A4
                }
                val size = if (w > h) known.asLandscape() else known.asPortrait()
                val attributes = PrintAttributes.Builder()
                    .setMediaSize(size)
                    .setMinMargins(PrintAttributes.Margins(mils(l), mils(t), mils(r), mils(b)))
                    .build()
                val source = binding.webView.createPrintDocumentAdapter(name)
                val adapter = object : PrintDocumentAdapter() {
                    override fun onStart() = source.onStart()
                    override fun onLayout(
                        old: PrintAttributes?, new: PrintAttributes,
                        signal: android.os.CancellationSignal?,
                        callback: PrintDocumentAdapter.LayoutResultCallback, extras: Bundle?
                    ) {
                        // the print dialog drops our margins, so put them back
                        val fixed = PrintAttributes.Builder()
                            .setMediaSize(new.mediaSize ?: size)
                            .setResolution(
                                new.resolution ?: PrintAttributes.Resolution("pdf", "pdf", 600, 600)
                            )
                            .setColorMode(PrintAttributes.COLOR_MODE_COLOR)
                            .setMinMargins(attributes.minMargins!!)
                            .build()
                        source.onLayout(old, fixed, signal, callback, extras)
                    }
                    override fun onWrite(
                        pages: Array<out android.print.PageRange>,
                        file: android.os.ParcelFileDescriptor,
                        signal: android.os.CancellationSignal,
                        callback: PrintDocumentAdapter.WriteResultCallback
                    ) = source.onWrite(pages, file, signal, callback)
                    override fun onFinish() {
                        source.onFinish()
                        // bring the on-screen page breaks back
                        _binding?.webView?.evaluateJavascript("Page.apply()", null)
                    }
                }
                (getSystemService(PRINT_SERVICE) as PrintManager).print(name, adapter, attributes)
            }
    }

    override fun onSaveInstanceState(outState: Bundle) {
        super.onSaveInstanceState(outState)
        outState.putString("file", intent.getStringExtra("file"))
    }

    override fun onPause() {
        _binding?.webView?.evaluateJavascript("Files.autosave()", null)
        super.onPause()
    }

    private fun ask(
        message: String, input: android.view.View?, ok: () -> Unit, cancel: (() -> Unit)?
    ): Boolean {
        val dialog = androidx.appcompat.app.AlertDialog.Builder(this)
            .setMessage(message)
            .setView(input)
            .setPositiveButton("ঠিক আছে") { _, _ -> ok() }
            .setOnCancelListener { (cancel ?: ok)() }
        if (cancel != null) dialog.setNegativeButton("বাতিল") { _, _ -> cancel() }
        dialog.show()
        return true
    }

    private fun toast(message: String) =
        Toast.makeText(this, message, Toast.LENGTH_SHORT).show()

    override fun onDestroy() {
        _binding?.webView?.destroy()
        super.onDestroy()
        _binding = null
    }
}
