package com.faij.miniword.template

import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.util.LruCache
import android.widget.ImageView
import java.util.concurrent.Executors

/** Loads preview pictures (private bucket, so with the login token) and keeps them in memory. */
object Previews {
    private val cache = object : LruCache<String, Bitmap>(24 * 1024 * 1024) {
        override fun sizeOf(key: String, value: Bitmap) = value.byteCount
    }
    private val pool = Executors.newFixedThreadPool(3)

    fun load(path: String, view: ImageView) {
        view.tag = path
        val hit = cache.get(path)
        if (hit != null) {
            view.setImageBitmap(hit)
            return
        }
        view.setImageDrawable(null)
        pool.execute {
            val bytes = Supabase.download(path) ?: return@execute
            val bitmap = BitmapFactory.decodeByteArray(bytes, 0, bytes.size) ?: return@execute
            cache.put(path, bitmap)
            view.post { if (view.tag == path) view.setImageBitmap(bitmap) }
        }
    }
}
