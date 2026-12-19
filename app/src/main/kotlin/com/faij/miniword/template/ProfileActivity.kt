package com.faij.miniword.template

import android.os.Bundle
import android.view.View
import android.widget.Toast
import androidx.appcompat.app.AlertDialog
import androidx.appcompat.app.AppCompatActivity
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.updatePadding
import androidx.recyclerview.widget.GridLayoutManager
import androidx.recyclerview.widget.RecyclerView
import com.faij.miniword.databinding.ActivityProfileBinding

/** My email, my channel name, and everything I posted (press and hold to edit). */
class ProfileActivity : AppCompatActivity() {

    private lateinit var binding: ActivityProfileBinding
    private lateinit var pager: TemplatePager
    private lateinit var adapter: TemplateGridAdapter

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        Supabase.init(this)
        binding = ActivityProfileBinding.inflate(layoutInflater)
        setContentView(binding.root)
        supportActionBar?.hide()
        ViewCompat.setOnApplyWindowInsetsListener(binding.root) { v, insets ->
            val b = insets.getInsets(WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.ime())
            v.updatePadding(b.left, b.top, b.right, b.bottom)
            WindowInsetsCompat.CONSUMED
        }
        binding.btnBack.setOnClickListener { finish() }
        binding.tvEmail.text = Supabase.email.orEmpty()
        showChannel(Supabase.channel.orEmpty())
        Thread {
            val name = Supabase.loadProfile()
            runOnUiThread { if (name != null) showChannel(name) }
        }.start()

        binding.btnSaveChannel.setOnClickListener { saveChannel() }
        binding.btnLogout.setOnClickListener {
            AlertDialog.Builder(this).setTitle("লগআউট করবেন?")
                .setPositiveButton("লগআউট") { _, _ ->
                    Supabase.signOut()
                    Supabase.dirty = true
                    finish()
                }
                .setNegativeButton("বাতিল", null).show()
        }

        pager = TemplatePager(
            { block -> runOnUiThread { block() } }, Supabase.userId,
            object : TemplatePager.Listener {
                override fun onReset() {
                    adapter.notifyDataSetChanged()
                    binding.tvEmpty.visibility = View.GONE
                }

                override fun onLoading(on: Boolean) {
                    binding.progress.visibility = if (on) View.VISIBLE else View.GONE
                }

                override fun onAdded(start: Int, count: Int) = adapter.notifyItemRangeInserted(start, count)

                override fun onFinished(empty: Boolean) {
                    binding.tvEmpty.visibility = if (empty) View.VISIBLE else View.GONE
                    binding.tvEmpty.text = "আপনি এখনো কোনো টেমপ্লেট পোস্ট করেননি"
                }

                override fun onFailed() = toast("লোড করা যায়নি, ইন্টারনেট দেখুন")
            }
        )
        adapter = TemplateGridAdapter(
            pager.items, false, { t -> TemplateUi.openDetail(this, t) }, { }, { t -> options(t) }
        )
        binding.recycler.layoutManager = GridLayoutManager(this, 2)
        binding.recycler.adapter = adapter
        binding.recycler.addOnScrollListener(object : RecyclerView.OnScrollListener() {
            override fun onScrolled(rv: RecyclerView, dx: Int, dy: Int) {
                if (dy > 0 && !rv.canScrollVertically(1)) pager.loadMore()
            }
        })
        pager.reload()
    }

    override fun onResume() {
        super.onResume()
        // coming back from the detail screen (a post may have been deleted)
        if (Supabase.dirty && ::pager.isInitialized) pager.reload()
    }

    private fun showChannel(name: String) {
        binding.etChannel.setText(name)
        binding.tvAvatar.text = (name.ifEmpty { Supabase.email.orEmpty() }).trim().take(1).uppercase()
    }

    private fun saveChannel() {
        val name = binding.etChannel.text.toString().trim()
        binding.btnSaveChannel.isEnabled = false
        Thread {
            val error = Supabase.updateChannel(name)
            runOnUiThread {
                binding.btnSaveChannel.isEnabled = true
                if (error == null) {
                    showChannel(name)
                    toast("চ্যানেলের নাম বদলানো হয়েছে")
                } else {
                    toast(error)
                }
            }
        }.start()
    }

    private fun options(t: Template) {
        AlertDialog.Builder(this).setTitle(t.title)
            .setItems(arrayOf("টাইটেল ও দৃশ্যমানতা এডিট", "মুছে ফেলুন")) { _, which ->
                if (which == 0) edit(t) else confirmDelete(t)
            }.show()
    }

    private fun edit(t: Template) {
        TemplateUi.ask(this, "এডিট করুন", t.title, t.isPublic, "সেভ") { title, isPublic ->
            Thread {
                val error = Supabase.updateTemplate(t.id, title, isPublic)
                runOnUiThread {
                    toast(error ?: "আপডেট হয়েছে")
                    if (error == null) pager.reload()
                }
            }.start()
        }
    }

    private fun confirmDelete(t: Template) {
        AlertDialog.Builder(this).setTitle("“${t.title}” মুছবেন?")
            .setPositiveButton("মুছুন") { _, _ ->
                Thread {
                    val error = Supabase.delete(t)
                    runOnUiThread {
                        toast(error ?: "মুছে ফেলা হয়েছে")
                        if (error == null) pager.reload()
                    }
                }.start()
            }
            .setNegativeButton("বাতিল", null).show()
    }

    private fun toast(message: String) = Toast.makeText(this, message, Toast.LENGTH_SHORT).show()
}
