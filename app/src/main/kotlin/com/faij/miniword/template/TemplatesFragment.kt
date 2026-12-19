package com.faij.miniword.template

import android.content.Intent
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.text.Editable
import android.text.TextWatcher
import android.util.Patterns
import android.view.LayoutInflater
import android.view.View
import android.view.ViewGroup
import android.view.inputmethod.EditorInfo
import android.widget.PopupMenu
import android.widget.Toast
import androidx.fragment.app.Fragment
import androidx.recyclerview.widget.GridLayoutManager
import androidx.recyclerview.widget.RecyclerView
import com.faij.miniword.databinding.FragmentTemplatesBinding
import com.faij.miniword.databinding.ItemTemplateBinding

class TemplatesFragment : Fragment() {

    private var binding: FragmentTemplatesBinding? = null
    private val items = ArrayList<Template>()
    private val handler = Handler(Looper.getMainLooper())
    private val adapter = GridAdapter()
    private var query = ""
    private var loading = false
    private var more = true
    private var generation = 0
    private val search = Runnable { reload() }

    override fun onCreateView(i: LayoutInflater, c: ViewGroup?, s: Bundle?): View =
        FragmentTemplatesBinding.inflate(i, c, false).also { binding = it }.root

    override fun onViewCreated(view: View, s: Bundle?) {
        Supabase.init(requireContext())
        val b = binding!!
        b.recycler.layoutManager = GridLayoutManager(requireContext(), 2)
        b.recycler.adapter = adapter
        b.recycler.addOnScrollListener(object : RecyclerView.OnScrollListener() {
            override fun onScrolled(rv: RecyclerView, dx: Int, dy: Int) {
                if (dy > 0 && !rv.canScrollVertically(1)) loadMore()
            }
        })
        b.btnLogin.setOnClickListener { auth(false) }
        b.btnSignup.setOnClickListener { auth(true) }
        b.btnAccount.setOnClickListener { accountMenu(it) }
        b.etSearch.addTextChangedListener(object : TextWatcher {
            override fun beforeTextChanged(t: CharSequence?, a: Int, c: Int, d: Int) {}
            override fun onTextChanged(t: CharSequence?, a: Int, c: Int, d: Int) {}
            override fun afterTextChanged(e: Editable?) {
                handler.removeCallbacks(search)
                handler.postDelayed(search, 400)
            }
        })
        b.etSearch.setOnEditorActionListener { _, action, _ ->
            if (action == EditorInfo.IME_ACTION_SEARCH) {
                handler.removeCallbacks(search)
                reload()
                true
            } else false
        }
        render()
    }

    override fun onResume() {
        super.onResume()
        refreshIfDirty()
    }

    override fun onHiddenChanged(hidden: Boolean) {
        super.onHiddenChanged(hidden)
        if (!hidden) refreshIfDirty()
    }

    override fun onDestroyView() {
        handler.removeCallbacks(search)
        binding = null
        super.onDestroyView()
    }

    private fun refreshIfDirty() {
        if (binding != null && Supabase.dirty && Supabase.loggedIn) {
            Supabase.dirty = false
            reload()
        }
    }

    /** Shows the login form or the list, depending on whether someone is signed in. */
    private fun render() {
        val b = binding ?: return
        val inside = Supabase.loggedIn
        b.authGroup.visibility = if (inside) View.GONE else View.VISIBLE
        b.listGroup.visibility = if (inside) View.VISIBLE else View.GONE
        if (inside && items.isEmpty() && !loading) reload()
        if (!inside) {
            generation++
            items.clear()
            adapter.notifyDataSetChanged()
            loading = false
        }
    }

    private fun reload() {
        val b = binding ?: return
        generation++
        items.clear()
        adapter.notifyDataSetChanged()
        more = true
        loading = false
        query = b.etSearch.text.toString().trim()
        b.tvEmpty.visibility = View.GONE
        loadMore()
    }

    private fun loadMore() {
        if (loading || !more) return
        loading = true
        val gen = generation
        val q = query
        val offset = items.size
        binding?.progress?.visibility = View.VISIBLE
        Thread {
            val result = Supabase.list(q, offset)
            activity?.runOnUiThread {
                val b = binding ?: return@runOnUiThread
                if (gen != generation) return@runOnUiThread
                loading = false
                b.progress.visibility = View.GONE
                if (result == null) {
                    if (!Supabase.loggedIn) render() else toast("লোড করা যায়নি, ইন্টারনেট দেখুন")
                    return@runOnUiThread
                }
                val start = items.size
                items.addAll(result)
                more = result.size >= Supabase.PAGE
                adapter.notifyItemRangeInserted(start, result.size)
                b.tvEmpty.visibility = if (items.isEmpty()) View.VISIBLE else View.GONE
                b.tvEmpty.text = if (q.isEmpty()) "এখনো কোনো টেমপ্লেট নেই" else "“$q” পাওয়া যায়নি"
            }
        }.start()
    }

    private fun auth(signUp: Boolean) {
        val b = binding ?: return
        val email = b.etEmail.text.toString().trim()
        val password = b.etPassword.text.toString()
        if (!Patterns.EMAIL_ADDRESS.matcher(email).matches()) {
            b.tvAuthMsg.text = "সঠিক ইমেইল দিন"
            return
        }
        if (password.length < 6) {
            b.tvAuthMsg.text = "পাসওয়ার্ড কমপক্ষে ৬ অক্ষর হতে হবে"
            return
        }
        busy(true)
        Thread {
            val error = if (signUp) Supabase.signUp(email, password) else Supabase.signIn(email, password)
            activity?.runOnUiThread {
                val v = binding ?: return@runOnUiThread
                busy(false)
                when (error) {
                    null -> {
                        v.etPassword.text.clear()
                        v.tvAuthMsg.text = ""
                        render()
                    }
                    "CONFIRM" -> {
                        v.tvAuthMsg.text = "আপনার ইমেইলে একটি কনফার্মেশন লিংক পাঠানো হয়েছে। কনফার্ম করে লগইন করুন।"
                    }
                    else -> {
                        v.tvAuthMsg.text = error
                    }
                }
            }
        }.start()
    }

    private fun busy(on: Boolean) {
        val b = binding ?: return
        b.btnLogin.isEnabled = !on
        b.btnSignup.isEnabled = !on
        b.authProgress.visibility = if (on) View.VISIBLE else View.GONE
    }

    private fun accountMenu(anchor: View) {
        val menu = PopupMenu(requireContext(), anchor)
        menu.menu.add(Supabase.email ?: "")
        menu.menu.add("লগআউট")
        menu.setOnMenuItemClickListener {
            if (it.title == "লগআউট") {
                Supabase.signOut()
                render()
            }
            true
        }
        menu.show()
    }

    private fun toast(message: String) = Toast.makeText(context, message, Toast.LENGTH_SHORT).show()

    private inner class GridAdapter : RecyclerView.Adapter<Holder>() {
        override fun getItemCount() = items.size

        override fun onCreateViewHolder(parent: ViewGroup, type: Int) =
            Holder(ItemTemplateBinding.inflate(layoutInflater, parent, false))

        override fun onBindViewHolder(holder: Holder, position: Int) {
            val t = items[position]
            holder.item.tvTitle.text = t.title
            Previews.load(t.previewPath, holder.item.ivPreview)
            holder.item.root.setOnClickListener {
                startActivity(
                    Intent(requireContext(), TemplateDetailActivity::class.java)
                        .putExtra("id", t.id).putExtra("title", t.title).putExtra("author", t.author)
                        .putExtra("userId", t.userId).putExtra("docPath", t.docPath)
                        .putExtra("previewPath", t.previewPath)
                )
            }
        }
    }

    private class Holder(val item: ItemTemplateBinding) : RecyclerView.ViewHolder(item.root)
}
