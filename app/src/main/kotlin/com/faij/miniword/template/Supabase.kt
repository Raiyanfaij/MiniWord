package com.faij.miniword.template

import android.content.Context
import android.content.SharedPreferences
import org.json.JSONArray
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL
import java.net.URLEncoder
import java.util.UUID

class Template(
    val id: String, val title: String, val channel: String, val userId: String,
    val docPath: String, val previewPath: String, val isPublic: Boolean, val downloads: Int
)

/** Talks to Supabase over plain HTTPS (no extra library): login, template list, upload, download. */
object Supabase {
    // Fill these two from Supabase Dashboard > Project Settings > API
    const val BASE_URL = "https://pxxvbnklrwxzvwgklkjr.supabase.co"
    const val ANON_KEY = "sb_publishable_KSKHSbzPbF_HIDQSK8-qGQ_S0vwiESP"

    const val PAGE = 20
    const val MAX_DOC = 5 * 1024 * 1024

    /** Set after a post or delete so the Template list reloads. */
    @Volatile var dirty = false

    class Res(val code: Int, val body: ByteArray) {
        val ok get() = code in 200..299
        val text get() = String(body, Charsets.UTF_8)
    }

    private var prefs: SharedPreferences? = null

    fun init(context: Context) {
        if (prefs == null) {
            prefs = context.applicationContext.getSharedPreferences("supabase", Context.MODE_PRIVATE)
        }
    }

    private fun p() = checkNotNull(prefs) { "Supabase.init() was not called" }

    val email: String? get() = p().getString("email", null)
    val userId: String? get() = p().getString("uid", null)
    val channel: String? get() = p().getString("channel", null)
    val loggedIn: Boolean get() = !p().getString("refresh", null).isNullOrEmpty()

    // ---------- HTTP ----------

    private fun call(
        method: String, path: String, body: ByteArray?, type: String?,
        token: String?, extra: Map<String, String>
    ): Res {
        val c = URL(BASE_URL + path).openConnection() as HttpURLConnection
        try {
            c.requestMethod = method
            c.connectTimeout = 15000
            c.readTimeout = 40000
            c.setRequestProperty("apikey", ANON_KEY)
            if (token != null) c.setRequestProperty("Authorization", "Bearer $token")
            if (type != null) c.setRequestProperty("Content-Type", type)
            for ((k, v) in extra) c.setRequestProperty(k, v)
            if (body != null) {
                c.doOutput = true
                c.setFixedLengthStreamingMode(body.size)
                c.outputStream.use { it.write(body) }
            }
            val code = c.responseCode
            val stream = if (code >= 400) c.errorStream else c.inputStream
            return Res(code, stream?.use { it.readBytes() } ?: ByteArray(0))
        } catch (e: Exception) {
            return Res(0, (e.message ?: "network").toByteArray())
        } finally {
            c.disconnect()
        }
    }

    /** A request as the signed-in user; refreshes an expired login once. */
    private fun api(
        method: String, path: String, body: ByteArray? = null, type: String? = null,
        extra: Map<String, String> = emptyMap()
    ): Res {
        if (System.currentTimeMillis() > p().getLong("exp", 0) - 60_000) refresh()
        var r = call(method, path, body, type, p().getString("access", null), extra)
        val expired = r.code == 401 || ((r.code == 400 || r.code == 403) && r.text.contains("exp"))
        if (expired && refresh()) r = call(method, path, body, type, p().getString("access", null), extra)
        return r
    }

    private fun json(vararg pairs: Pair<String, String>): ByteArray {
        val o = JSONObject()
        for ((k, v) in pairs) o.put(k, v)
        return o.toString().toByteArray()
    }

    private fun message(r: Res): String {
        if (r.code == 0) return "ইন্টারনেট সংযোগ নেই"
        val raw = runCatching {
            val j = JSONObject(r.text)
            j.optString("msg").ifEmpty { j.optString("error_description") }
                .ifEmpty { j.optString("message") }.ifEmpty { j.optString("error") }
        }.getOrDefault("")
        return when {
            raw.contains("Invalid login", true) -> "ইমেইল বা পাসওয়ার্ড ভুল"
            raw.contains("not confirmed", true) -> "আগে ইমেইল কনফার্ম করুন"
            raw.contains("already registered", true) -> "এই ইমেইল আগে থেকেই আছে, লগইন করুন"
            raw.contains("rate limit", true) -> "কিছুক্ষণ পরে আবার চেষ্টা করুন"
            raw.isNotEmpty() -> raw
            else -> "ত্রুটি (${r.code})"
        }
    }

    // ---------- login ----------

    private fun save(j: JSONObject) {
        val e = p().edit()
        e.putString("access", j.getString("access_token"))
        e.putString("refresh", j.optString("refresh_token"))
        e.putLong("exp", System.currentTimeMillis() + j.optLong("expires_in", 3600) * 1000)
        val user = j.optJSONObject("user")
        if (user != null) {
            e.putString("uid", user.optString("id"))
            e.putString("email", user.optString("email"))
        }
        e.apply()
    }

    /** Returns null on success, otherwise a message to show. */
    fun signIn(email: String, password: String): String? {
        val r = call(
            "POST", "/auth/v1/token?grant_type=password",
            json("email" to email, "password" to password), "application/json", null, emptyMap()
        )
        if (!r.ok) return message(r)
        save(JSONObject(r.text))
        return null
    }

    /** null = signed in, "CONFIRM" = confirmation email sent, otherwise an error message. */
    fun signUp(email: String, password: String, channel: String): String? {
        val body = JSONObject().put("email", email).put("password", password)
            .put("data", JSONObject().put("channel_name", channel))
        val r = call("POST", "/auth/v1/signup", body.toString().toByteArray(), "application/json", null, emptyMap())
        if (!r.ok) return message(r)
        val j = JSONObject(r.text)
        if (!j.has("access_token")) return "CONFIRM"
        save(j)
        return null
    }

    @Synchronized
    private fun refresh(): Boolean {
        val token = p().getString("refresh", null)
        if (token.isNullOrEmpty()) return false
        val r = call(
            "POST", "/auth/v1/token?grant_type=refresh_token",
            json("refresh_token" to token), "application/json", null, emptyMap()
        )
        if (r.ok) {
            save(JSONObject(r.text))
            return true
        }
        if (r.code in 400..499) signOut()
        return false
    }

    fun signOut() {
        p().edit().clear().apply()
    }

    // ---------- templates ----------

    private fun parse(o: JSONObject) = Template(
        o.getString("id"), o.getString("title"),
        o.optJSONObject("profiles")?.optString("channel_name").orEmpty(),
        o.getString("user_id"), o.getString("doc_path"), o.getString("preview_path"),
        o.optBoolean("is_public", true), o.optInt("download_count", 0)
    )

    /** Public templates plus my own private ones (the database decides). [owner] limits to one channel. */
    fun list(query: String, offset: Int, owner: String? = null): List<Template>? {
        var path = "/rest/v1/templates?select=id,title,user_id,doc_path,preview_path,is_public,download_count," +
            "profiles(channel_name)&order=created_at.desc&limit=$PAGE&offset=$offset"
        if (owner != null) path += "&user_id=eq.$owner"
        if (query.isNotBlank()) {
            path += "&title=ilike." + URLEncoder.encode("*${query.trim()}*", "UTF-8").replace("+", "%20")
        }
        val r = api("GET", path)
        if (!r.ok) return null
        val a = JSONArray(r.text)
        return List(a.length()) { i -> parse(a.getJSONObject(i)) }
    }

    // ---------- channel ----------

    /** Reads my channel name (creating a channel if the account somehow has none). */
    fun loadProfile(): String? {
        val uid = userId ?: return null
        val r = api("GET", "/rest/v1/profiles?select=channel_name&user_id=eq.$uid")
        if (!r.ok) return channel
        val a = JSONArray(r.text)
        if (a.length() > 0) {
            val name = a.getJSONObject(0).getString("channel_name")
            p().edit().putString("channel", name).apply()
            return name
        }
        val base = (email ?: "channel").substringBefore('@').trim().take(24).let { if (it.length < 2) "channel" else it }
        for (i in 0 until 3) {
            val name = if (i == 0) base else base + "_" + UUID.randomUUID().toString().take(4)
            val ins = api(
                "POST", "/rest/v1/profiles",
                JSONObject().put("user_id", uid).put("channel_name", name).toString().toByteArray(),
                "application/json", mapOf("Prefer" to "return=minimal")
            )
            if (ins.ok) {
                p().edit().putString("channel", name).apply()
                return name
            }
        }
        return null
    }

    fun updateChannel(name: String): String? {
        val n = name.trim()
        if (n.length < 2 || n.length > 30) return "চ্যানেলের নাম ২ থেকে ৩০ অক্ষরের হতে হবে"
        val r = api(
            "POST", "/rest/v1/rpc/update_channel_name",
            JSONObject().put("p_name", n).toString().toByteArray(), "application/json"
        )
        if (r.code == 409 || r.text.contains("duplicate", true)) return "এই নামটি আগে থেকেই আছে, অন্য নাম দিন"
        if (!r.ok) return message(r)
        p().edit().putString("channel", n).apply()
        dirty = true
        return null
    }

    // ---------- template actions ----------

    fun updateTemplate(id: String, title: String, isPublic: Boolean): String? {
        val r = api(
            "POST", "/rest/v1/rpc/update_template",
            JSONObject().put("p_id", id).put("p_title", title.trim()).put("p_public", isPublic).toString().toByteArray(),
            "application/json"
        )
        if (!r.ok) return message(r)
        dirty = true
        return null
    }

    /** Adds one to the download counter (best effort). */
    fun countDownload(id: String) {
        api(
            "POST", "/rest/v1/rpc/increment_download",
            JSONObject().put("p_id", id).toString().toByteArray(), "application/json"
        )
        dirty = true
    }

    fun download(path: String): ByteArray? {
        val r = api("GET", "/storage/v1/object/authenticated/templates/$path")
        return if (r.ok) r.body else null
    }

    /** Uploads the document and its preview, then adds the row. Returns null on success. */
    fun publish(title: String, isPublic: Boolean, doc: ByteArray, preview: ByteArray): String? {
        val uid = userId ?: return "আগে লগইন করুন"
        if (doc.size > MAX_DOC) return "ফাইলটি বড় (সর্বোচ্চ ৫ MB)"
        val id = UUID.randomUUID().toString()
        val docPath = "$uid/$id.pwdoc"
        val previewPath = "$uid/$id.jpg"
        val up1 = api(
            "POST", "/storage/v1/object/templates/$docPath", doc, "application/json",
            mapOf("x-upsert" to "false")
        )
        if (!up1.ok) return message(up1)
        val up2 = api(
            "POST", "/storage/v1/object/templates/$previewPath", preview, "image/jpeg",
            mapOf("x-upsert" to "false")
        )
        if (!up2.ok) {
            removeFile(docPath)
            return message(up2)
        }
        val row = JSONObject().put("id", id).put("title", title.trim())
            .put("doc_path", docPath).put("preview_path", previewPath).put("size_bytes", doc.size)
            .put("is_public", isPublic)
        val ins = api(
            "POST", "/rest/v1/templates", row.toString().toByteArray(), "application/json",
            mapOf("Prefer" to "return=minimal")
        )
        if (!ins.ok) {
            removeFile(docPath)
            removeFile(previewPath)
            return message(ins)
        }
        dirty = true
        return null
    }

    fun delete(t: Template): String? {
        val r = api("DELETE", "/rest/v1/templates?id=eq.${t.id}")
        if (!r.ok) return message(r)
        removeFile(t.docPath)
        removeFile(t.previewPath)
        dirty = true
        return null
    }

    private fun removeFile(path: String) {
        api("DELETE", "/storage/v1/object/templates/$path")
    }
}
