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
import android.widget.Toast
import androidx.fragment.app.Fragment
import androidx.recyclerview.widget.GridLayoutManager
import androidx.recyclerview.widget.RecyclerView
import com.faij.miniword.databinding.FragmentTemplatesBinding

class TemplatesFragment : Fragment() {

    private var binding: FragmentTemplatesBinding? = null
    private val handler = Handler(Looper.getMainLooper())
    private val search = Runnable { pager.reload(binding?.etSearch?.text?.toString()?.trim().orEmpty()) }
    private var signupMode = false

    private val pager: TemplatePager = TemplatePager(
        { block -> activity?.runOnUiThread { block() } }, null,
        object : TemplatePager.Listener {
            override fun onReset() {
                adapter.notifyDataSetChanged()
                binding?.tvEmpty?.visibility = View.GONE
            }

            override fun onLoading(on: Boolean) {
                binding?.progress?.visibility = if (on) View.VISIBLE else View.GONE
            }

            override fun onAdded(start: Int, count: Int) = adapter.notifyItemRangeInserted(start, count)

            override fun onFinished(empty: Boolean) {
                val b = binding ?: return
                b.tvEmpty.visibility = if (empty) View.VISIBLE else View.GONE
                val q = pager.query
                b.tvEmpty.text = if (q.isEmpty()) "এখনো কোনো টেমপ্লেট নেই" else "“$q” পাওয়া যায়নি"
            }

            override fun onFailed() {
                if (!Supabase.loggedIn) render() else toast("লোড করা যায়নি, ইন্টারনেট দেখুন")
            }
        }
    )

    private val adapter: TemplateGridAdapter = TemplateGridAdapter(
        pager.items, true,
        { t -> TemplateUi.openDetail(requireContext(), t) },
        { t -> TemplateUi.openChannel(requireContext(), t.userId, t.channel) }
    )

    override fun onCreateView(i: LayoutInflater, c: ViewGroup?, s: Bundle?): View =
        FragmentTemplatesBinding.inflate(i, c, false).also { binding = it }.root

    override fun onViewCreated(view: View, s: Bundle?) {
        Supabase.init(requireContext())
        val b = binding!!
        b.recycler.layoutManager = GridLayoutManager(requireContext(), 2)
        b.recycler.adapter = adapter
        b.recycler.addOnScrollListener(object : RecyclerView.OnScrollListener() {
            override fun onScrolled(rv: RecyclerView, dx: Int, dy: Int) {
                if (dy > 0 && !rv.canScrollVertically(1)) pager.loadMore()
            }
        })
        b.btnLogin.setOnClickListener { if (signupMode) setMode(false) else auth(false) }
        b.btnSignup.setOnClickListener { if (!signupMode) setMode(true) else auth(true) }
        b.btnAccount.setOnClickListener { startActivity(Intent(requireContext(), ProfileActivity::class.java)) }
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
                search.run()
                true
            } else false
        }
        render()
    }

    override fun onResume() {
        super.onResume()
        refreshIfNeeded()
    }

    override fun onHiddenChanged(hidden: Boolean) {
        super.onHiddenChanged(hidden)
        if (!hidden) refreshIfNeeded()
    }

    override fun onDestroyView() {
        handler.removeCallbacks(search)
        binding = null
        super.onDestroyView()
    }

    private fun refreshIfNeeded() {
        if (binding == null) return
        if (!Supabase.loggedIn) {
            render()
        } else {
            showAvatar()
            if (Supabase.dirty) {
                Supabase.dirty = false
                pager.reload()
            }
        }
    }

    /** Login form when signed out, the list when signed in. */
    private fun render() {
        val b = binding ?: return
        val inside = Supabase.loggedIn
        b.authGroup.visibility = if (inside) View.GONE else View.VISIBLE
        b.listGroup.visibility = if (inside) View.VISIBLE else View.GONE
        if (inside) {
            showAvatar()
            if (pager.items.isEmpty()) pager.reload()
        } else {
            pager.reset()
        }
    }

    /** The round profile button shows the first letter of the channel name. */
    private fun showAvatar() {
        val b = binding ?: return
        fun letter() = (Supabase.channel ?: Supabase.email ?: "?").trim().take(1).uppercase()
        b.btnAccount.text = letter()
        if (Supabase.channel == null) {
            Thread {
                Supabase.loadProfile()
                activity?.runOnUiThread { binding?.btnAccount?.text = letter() }
            }.start()
        }
    }

    private fun setMode(signup: Boolean) {
        val b = binding ?: return
        signupMode = signup
        b.etChannel.visibility = if (signup) View.VISIBLE else View.GONE
        b.btnLogin.text = if (signup) "← লগইনে ফিরুন" else "লগইন"
        b.btnSignup.text = if (signup) "অ্যাকাউন্ট খুলুন" else "নতুন অ্যাকাউন্ট খুলুন"
        b.tvAuthMsg.text = ""
    }

    private fun auth(signUp: Boolean) {
        val b = binding ?: return
        val email = b.etEmail.text.toString().trim()
        val password = b.etPassword.text.toString()
        val channel = b.etChannel.text.toString().trim()
        val problem = when {
            !Patterns.EMAIL_ADDRESS.matcher(email).matches() -> "সঠিক ইমেইল দিন"
            password.length < 6 -> "পাসওয়ার্ড কমপক্ষে ৬ অক্ষর হতে হবে"
            signUp && (channel.length < 2 || channel.length > 30) -> "চ্যানেলের নাম ২ থেকে ৩০ অক্ষরের হতে হবে"
            else -> null
        }
        if (problem != null) {
            b.tvAuthMsg.text = problem
            return
        }
        busy(true)
        Thread {
            val error = if (signUp) Supabase.signUp(email, password, channel) else Supabase.signIn(email, password)
            if (error == null) Supabase.loadProfile()
            activity?.runOnUiThread {
                val v = binding ?: return@runOnUiThread
                busy(false)
                when (error) {
                    null -> {
                        v.etPassword.text.clear()
                        v.tvAuthMsg.text = ""
                        setMode(false)
                        render()
                    }
                    "CONFIRM" -> {
                        v.tvAuthMsg.text = "আপনার ইমেইলে একটি কনফার্মেশন লিংক পাঠানো হয়েছে। কনফার্ম করে লগইন করুন।"
                        setMode(false)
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

    private fun toast(message: String) = Toast.makeText(context, message, Toast.LENGTH_SHORT).show()
}
