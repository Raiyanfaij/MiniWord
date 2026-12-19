package com.faij.miniword.template

import android.content.Intent
import android.os.Bundle
import android.view.View
import android.widget.Toast
import androidx.appcompat.app.AlertDialog
import androidx.appcompat.app.AppCompatActivity
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.updatePadding
import com.faij.miniword.databinding.ActivityTemplateDetailBinding
import com.faij.miniword.editor.EditorActivity
import com.faij.miniword.editor.Projects
import org.json.JSONObject
import java.io.File

class TemplateDetailActivity : AppCompatActivity() {

    private lateinit var binding: ActivityTemplateDetailBinding

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        Supabase.init(this)
        binding = ActivityTemplateDetailBinding.inflate(layoutInflater)
        setContentView(binding.root)
        supportActionBar?.hide()
        ViewCompat.setOnApplyWindowInsetsListener(binding.root) { v, insets ->
            val b = insets.getInsets(WindowInsetsCompat.Type.systemBars())
            v.updatePadding(b.left, b.top, b.right, b.bottom)
            WindowInsetsCompat.CONSUMED
        }
        val t = Template(
            intent.getStringExtra("id").orEmpty(), intent.getStringExtra("title").orEmpty(),
            intent.getStringExtra("channel").orEmpty(), intent.getStringExtra("userId").orEmpty(),
            intent.getStringExtra("docPath").orEmpty(), intent.getStringExtra("previewPath").orEmpty(),
            intent.getBooleanExtra("isPublic", true), intent.getIntExtra("downloads", 0)
        )
        binding.tvTitle.text = t.title
        binding.tvAuthor.text = "চ্যানেল: ${t.channel}"
        binding.tvAuthor.setOnClickListener { TemplateUi.openChannel(this, t.userId, t.channel) }
        binding.tvStats.text = TemplateUi.stats(t)
        Previews.load(t.previewPath, binding.ivPreview)
        binding.btnBack.setOnClickListener { finish() }
        binding.btnDownload.setOnClickListener { download(t) }
        binding.btnDelete.visibility = if (t.userId == Supabase.userId) View.VISIBLE else View.GONE
        binding.btnDelete.setOnClickListener {
            AlertDialog.Builder(this).setTitle("পোস্টটি মুছবেন?")
                .setPositiveButton("মুছুন") { _, _ -> remove(t) }
                .setNegativeButton("বাতিল", null).show()
        }
    }

    private fun busy(on: Boolean) {
        binding.progress.visibility = if (on) View.VISIBLE else View.GONE
        binding.btnDownload.isEnabled = !on
        binding.btnDelete.isEnabled = !on
    }

    /** Saves the template as a new project (its title becomes the file name) and opens the editor. */
    private fun download(t: Template) {
        busy(true)
        Thread {
            val file = runCatching {
                val bytes = Supabase.download(t.docPath)!!
                val doc = JSONObject(String(bytes, Charsets.UTF_8))
                require(doc.has("html"))
                doc.put("title", t.title)
                File(Projects.dir(this), "doc_${System.currentTimeMillis()}.pwdoc")
                    .also { Projects.write(it, doc.toString()) }
            }.getOrNull()
            if (file != null) Supabase.countDownload(t.id)
            runOnUiThread {
                busy(false)
                if (file == null) {
                    toast("ডাউনলোড করা যায়নি")
                } else {
                    startActivity(Intent(this, EditorActivity::class.java).putExtra("file", file.name))
                    finish()
                }
            }
        }.start()
    }

    private fun remove(t: Template) {
        busy(true)
        Thread {
            val error = Supabase.delete(t)
            runOnUiThread {
                busy(false)
                toast(error ?: "মুছে ফেলা হয়েছে")
                if (error == null) finish()
            }
        }.start()
    }

    private fun toast(message: String) = Toast.makeText(this, message, Toast.LENGTH_SHORT).show()
}
