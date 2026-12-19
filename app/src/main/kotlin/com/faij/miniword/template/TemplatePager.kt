package com.faij.miniword.template

/** Loads templates page by page for one list (everything, one channel, or my own). */
class TemplatePager(
    private val ui: (() -> Unit) -> Unit,
    private val owner: String?,
    private val listener: Listener
) {
    interface Listener {
        fun onReset()
        fun onLoading(on: Boolean)
        fun onAdded(start: Int, count: Int)
        fun onFinished(empty: Boolean)
        fun onFailed()
    }

    val items = ArrayList<Template>()
    var query = ""
        private set
    private var loading = false
    private var more = true
    private var generation = 0

    fun reload(newQuery: String = query) {
        reset()
        query = newQuery
        loadMore()
    }

    fun reset() {
        generation++
        items.clear()
        more = true
        loading = false
        listener.onReset()
    }

    fun loadMore() {
        if (loading || !more) return
        loading = true
        val gen = generation
        val q = query
        val offset = items.size
        listener.onLoading(true)
        Thread {
            val result = Supabase.list(q, offset, owner)
            ui {
                if (gen == generation) {
                    loading = false
                    listener.onLoading(false)
                    if (result == null) {
                        listener.onFailed()
                    } else {
                        val start = items.size
                        items.addAll(result)
                        more = result.size >= Supabase.PAGE
                        listener.onAdded(start, result.size)
                        listener.onFinished(items.isEmpty())
                    }
                }
            }
        }.start()
    }
}
