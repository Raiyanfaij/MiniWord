package com.faij.miniword.editor

import android.content.Context
import android.graphics.Typeface
import android.net.Uri
import android.provider.OpenableColumns
import java.io.File
import java.io.InputStream

/** Bundled fonts (assets/fonts) plus the ones the user adds (filesDir/fonts). */
object Fonts {
    fun userDir(context: Context) = File(context.filesDir, "fonts").apply { mkdirs() }

    private fun bundled(context: Context) = context.assets.list("fonts").orEmpty().toList()

    fun list(context: Context): List<String> =
        (bundled(context) + userDir(context).list().orEmpty())
            .filter { it.endsWith(".ttf", true) || it.endsWith(".otf", true) }
            .distinct().sorted()

    fun open(context: Context, name: String): InputStream {
        val added = File(userDir(context), File(name).name)
        return if (added.exists()) added.inputStream() else context.assets.open("fonts/$name")
    }

    fun typeface(context: Context, name: String): Typeface {
        val added = File(userDir(context), name)
        return if (added.exists()) Typeface.createFromFile(added)
        else Typeface.createFromAsset(context.assets, "fonts/$name")
    }

    fun add(context: Context, uri: Uri) {
        val name = context.contentResolver
            .query(uri, arrayOf(OpenableColumns.DISPLAY_NAME), null, null, null)?.use {
                if (it.moveToFirst()) it.getString(0) else null
            } ?: error("no name")
        require(name.endsWith(".ttf", true) || name.endsWith(".otf", true))
        val temp = File(context.cacheDir, "new_font")
        context.contentResolver.openInputStream(uri)!!.use { input ->
            temp.outputStream().use { input.copyTo(it) }
        }
        Typeface.Builder(temp).build() ?: error("bad font")
        temp.copyTo(File(userDir(context), File(name).name), overwrite = true)
    }
}
