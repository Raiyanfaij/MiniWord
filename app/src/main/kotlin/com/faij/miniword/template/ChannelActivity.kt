package com.faij.miniword.template

import android.os.Bundle
import android.view.View
import androidx.appcompat.app.AppCompatActivity
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.updatePadding
import androidx.recyclerview.widget.GridLayoutManager
import androidx.recyclerview.widget.RecyclerView
import com.faij.miniword.databinding.ActivityChannelBinding

/** All templates of one channel. */
class ChannelActivity : AppCompatActivity() {

    private lateinit var binding: ActivityChannelBinding
    private lateinit var pager: TemplatePager
    private lateinit var adapter: TemplateGridAdapter

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        Supabase.init(this)
        binding = ActivityChannelBinding.inflate(layoutInflater)
        setContentView(binding.root)
        supportActionBar?.hide()
        ViewCompat.setOnApplyWindowInsetsListener(binding.root) { v, insets ->
            val b = insets.getInsets(WindowInsetsCompat.Type.systemBars())
            v.updatePadding(b.left, b.top, b.right, b.bottom)
            WindowInsetsCompat.CONSUMED
        }
        val owner = intent.getStringExtra("userId").orEmpty()
        binding.tvChannelName.text = intent.getStringExtra("channel").orEmpty()
        binding.btnBack.setOnClickListener { finish() }

        pager = TemplatePager(
            { block -> runOnUiThread { block() } }, owner,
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
                    binding.tvEmpty.text = "এই চ্যানেলে এখনো কোনো টেমপ্লেট নেই"
                }

                override fun onFailed() {
                    binding.tvEmpty.visibility = View.VISIBLE
                    binding.tvEmpty.text = "লোড করা যায়নি, ইন্টারনেট দেখুন"
                }
            }
        )
        adapter = TemplateGridAdapter(
            pager.items, false, { t -> TemplateUi.openDetail(this, t) }, { }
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
        if (Supabase.dirty && ::pager.isInitialized) pager.reload()
    }
}
