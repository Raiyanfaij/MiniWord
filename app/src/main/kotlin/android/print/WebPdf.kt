// Deliberately in the android.print package: the callbacks below can only be created from here.
package android.print

import android.os.Bundle
import android.os.CancellationSignal
import android.os.ParcelFileDescriptor
import android.webkit.WebView
import java.io.File

/** Writes the WebView's pages straight to a real (vector) PDF file, without the print dialog. */
object WebPdf {
    /** [done] gets null on success, otherwise the reason. */
    fun write(web: WebView, name: String, attributes: PrintAttributes, out: File, done: (String?) -> Unit) {
        val adapter = web.createPrintDocumentAdapter(name)
        adapter.onStart()
        val finish = { error: String? ->
            runCatching { adapter.onFinish() }
            done(error)
        }
        adapter.onLayout(
            PrintAttributes.Builder().build(), attributes, CancellationSignal(),
            object : PrintDocumentAdapter.LayoutResultCallback() {
                override fun onLayoutFinished(info: PrintDocumentInfo?, changed: Boolean) {
                    val fd = runCatching {
                        ParcelFileDescriptor.open(
                            out,
                            ParcelFileDescriptor.MODE_READ_WRITE or ParcelFileDescriptor.MODE_CREATE or
                                ParcelFileDescriptor.MODE_TRUNCATE
                        )
                    }.getOrNull()
                    if (fd == null) {
                        finish("ফাইল তৈরি করা যায়নি")
                        return
                    }
                    adapter.onWrite(
                        arrayOf(PageRange.ALL_PAGES), fd, CancellationSignal(),
                        object : PrintDocumentAdapter.WriteResultCallback() {
                            override fun onWriteFinished(pages: Array<out PageRange>?) {
                                runCatching { fd.close() }
                                finish(null)
                            }

                            override fun onWriteFailed(error: CharSequence?) {
                                runCatching { fd.close() }
                                finish(error?.toString() ?: "লেখা যায়নি")
                            }

                            override fun onWriteCancelled() {
                                runCatching { fd.close() }
                                finish("বাতিল হয়েছে")
                            }
                        }
                    )
                }

                override fun onLayoutFailed(error: CharSequence?) = finish(error?.toString() ?: "পেজ সাজানো যায়নি")

                override fun onLayoutCancelled() = finish("বাতিল হয়েছে")
            },
            Bundle()
        )
    }
}
