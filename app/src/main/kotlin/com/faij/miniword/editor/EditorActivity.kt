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
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Rect
import android.view.PixelCopy
import com.faij.miniword.template.Supabase
import java.io.ByteArrayOutputStream
import java.io.File
import kotlin.math.roundToInt

class EditorActivity : AppCompatActivity() {

    private var _binding: ActivityEditorBinding? = null
    private val binding: ActivityEditorBinding
        get() = checkNotNull(_binding) { "Activity has been destroyed" }

    private var fileCallback: ValueCallback<Array<Uri>>? = null
    private var pendingText: String? = null
    private var publishStarted = false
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
        Supabase.init(this)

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
                override fun onPageFinished(view: WebView, url: String?) {
                    // opened from "Post to Template": wait for fonts and pages, then take the preview
                    if (intent.getBooleanExtra("publish", false) && !publishStarted) {
                        publishStarted = true
                        view.postDelayed({ capture() }, 2200)
                    }
                }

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

    // ---- Post to Template: picture of page 1, a title, then upload ----

    private fun capture() {
        val web = binding.webView
        web.evaluateJavascript("Snap.prepare()") { raw ->
            val box = runCatching { org.json.JSONObject(raw) }.getOrNull()
            if (box == null) {
                toast("প্রিভিউ তৈরি করা যায়নি")
                finish()
            } else {
                web.postDelayed({ shoot(box) }, 600)
            }
        }
    }

    private fun shoot(box: org.json.JSONObject) {
        val web = binding.webView
        val at = IntArray(2)
        web.getLocationInWindow(at)
        val x = box.getDouble("l").toInt().coerceIn(0, web.width - 1)
        val y = box.getDouble("t").toInt().coerceIn(0, web.height - 1)
        val w = box.getDouble("w").toInt().coerceAtMost(web.width - x).coerceAtLeast(1)
        val h = box.getDouble("h").toInt().coerceAtMost(web.height - y).coerceAtLeast(1)
        val shot = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)
        val deliver = { ok: Boolean ->
            web.evaluateJavascript("Snap.restore()", null)
            if (ok) {
                askTitle(shot)
            } else {
                toast("প্রিভিউ তৈরি করা যায়নি")
                finish()
            }
        }
        if (android.os.Build.VERSION.SDK_INT >= 26) {
            val area = Rect(at[0] + x, at[1] + y, at[0] + x + w, at[1] + y + h)
            PixelCopy.request(
                window, area, shot,
                { code -> deliver(code == PixelCopy.SUCCESS) },
                android.os.Handler(android.os.Looper.getMainLooper())
            )
        } else {
            val full = Bitmap.createBitmap(web.width, web.height, Bitmap.Config.ARGB_8888)
            web.draw(Canvas(full))
            Canvas(shot).drawBitmap(full, -x.toFloat(), -y.toFloat(), null)
            deliver(true)
        }
    }

    private fun askTitle(shot: Bitmap) {
        val input = android.widget.EditText(this)
        input.setText(Projects.title(project))
        input.setSelectAllOnFocus(true)
        androidx.appcompat.app.AlertDialog.Builder(this)
            .setTitle("টেমপ্লেটের টাইটেল")
            .setView(input)
            .setPositiveButton("পোস্ট করুন") { _, _ -> upload(input.text.toString(), shot) }
            .setNegativeButton("বাতিল") { _, _ -> finish() }
            .setOnCancelListener { finish() }
            .show()
    }

    private fun upload(title: String, shot: Bitmap) {
        if (title.isBlank()) {
            toast("টাইটেল দিন")
            askTitle(shot)
            return
        }
        toast("পোস্ট হচ্ছে…")
        Thread {
            val scaled = if (shot.width > 600) {
                Bitmap.createScaledBitmap(shot, 600, shot.height * 600 / shot.width, true)
            } else shot
            val jpeg = ByteArrayOutputStream()
            scaled.compress(Bitmap.CompressFormat.JPEG, 82, jpeg)
            val error = Supabase.publish(title, project.readBytes(), jpeg.toByteArray())
            runOnUiThread {
                toast(error ?: "টেমপ্লেটে পোস্ট হয়েছে ✅")
                finish()
            }
        }.start()
    }

    private fun toast(message: String) =
        Toast.makeText(this, message, Toast.LENGTH_SHORT).show()

    override fun onDestroy() {
        _binding?.webView?.destroy()
        super.onDestroy()
        _binding = null
    }
}
