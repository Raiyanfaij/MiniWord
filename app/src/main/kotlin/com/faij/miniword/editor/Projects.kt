package com.faij.miniword.editor

import android.content.Context
import android.net.Uri
import android.provider.OpenableColumns
import android.text.TextUtils
import org.json.JSONObject
import java.io.File

/** Saved documents live in the app's private folder, one .pwdoc per project. */
object Projects {
    fun dir(context: Context) = File(context.filesDir, "projects").apply { mkdirs() }

    fun list(context: Context): List<File> =
        dir(context).listFiles { f -> f.extension == "pwdoc" }
            ?.sortedByDescending { it.lastModified() }.orEmpty()

    fun title(file: File): String = runCatching {
        JSONObject(file.readText()).optString("title")
    }.getOrNull()?.ifBlank { null } ?: "Untitled"

    @Synchronized
    fun write(file: File, text: String) {
        val temp = File(file.path + ".tmp")
        temp.writeText(text)
        temp.renameTo(file)
    }

    fun rename(file: File, title: String) =
        write(file, JSONObject(file.readText()).put("title", title).toString())

    /** Copies an HTML, TXT or PWDOC file into a new project. Throws if it can't be read. */
    fun import(context: Context, uri: Uri): File {
        val resolver = context.contentResolver
        val name = runCatching {
            resolver.query(uri, arrayOf(OpenableColumns.DISPLAY_NAME), null, null, null)?.use {
                if (it.moveToFirst()) it.getString(0) else null
            }
        }.getOrNull() ?: uri.lastPathSegment ?: "Imported.html"
        val text = resolver.openInputStream(uri)!!.bufferedReader().use { it.readText() }
        val kind = name.substringAfterLast('.', "").lowercase()
        val json = if (kind == "pwdoc") JSONObject(text).toString() else {
            val type = resolver.getType(uri)
            val isText = kind == "txt" || type == "text/plain"
            require(isText || kind == "html" || kind == "htm" || type == "text/html")
            val html = if (!isText) text else text.lines()
                .joinToString("") { "<p>${TextUtils.htmlEncode(it).ifEmpty { "<br>" }}</p>" }
            JSONObject().put("title", name.substringBeforeLast('.')).put("html", html).toString()
        }
        val file = File(dir(context), "doc_${System.currentTimeMillis()}.pwdoc")
        write(file, json)
        return file
    }

    /** A copy of the project in the cache named after its title: the format that keeps everything. */
    fun toPwdoc(context: Context, project: File): File {
        val name = title(project)
        val out = File(context.cacheDir, "shared").apply { mkdirs() }
        return File(out, name.replace(Regex("[/\\\\:*?\"<>|]"), "_").take(60) + ".pwdoc")
            .also { it.writeBytes(project.readBytes()) }
    }

    /** Builds a standalone HTML copy of a project in the cache, ready to share. */
    fun toHtml(context: Context, project: File): File {
        val doc = JSONObject(project.readText())
        val title = doc.optString("title").ifBlank { "Untitled" }
        val page = doc.optJSONObject("page")
        val m = page?.optJSONObject("m")
        fun mm(key: String) = "${m?.optDouble(key, 18.0) ?: 18.0}mm"
        val paper = "${page?.optString("size", "A4") ?: "A4"} " +
            if (page?.optString("orient") == "l") "landscape" else "portrait"
        val out = File(context.cacheDir, "shared").apply { mkdirs() }
        return File(out, title.replace(Regex("[\\\\/:*?\"<>|]"), "_").take(60) + ".html").apply {
            writeText(
                "<!doctype html><html><head><meta charset=\"utf-8\">" +
                    "<meta name=\"viewport\" content=\"width=device-width,initial-scale=1\">" +
                    "<title>${TextUtils.htmlEncode(title)}</title><style>" +
                    "@page{size:$paper;margin:${mm("top")} ${mm("right")} ${mm("bottom")} ${mm("left")}}" +
                    "body{font:12pt/1.5 serif;padding:12px}table{width:100%;border-collapse:collapse}" +
                    "td{border:1px solid #333;padding:4px}img{max-width:100%}.pb{page-break-after:always}" +
                    "${doc.optString("css")}</style></head><body>${doc.optString("html")}</body></html>"
            )
        }
    }
}
