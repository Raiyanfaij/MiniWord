package com.faij.miniword.template

import android.content.Context
import android.content.Intent
import android.view.View
import android.view.ViewGroup
import android.view.LayoutInflater
import android.widget.EditText
import android.widget.LinearLayout
import android.widget.RadioButton
import android.widget.RadioGroup
import android.widget.Toast
import androidx.appcompat.app.AlertDialog
import androidx.recyclerview.widget.RecyclerView
import com.faij.miniword.databinding.ItemTemplateBinding

object TemplateUi {

    fun openDetail(context: Context, t: Template) = context.startActivity(
        Intent(context, TemplateDetailActivity::class.java)
            .putExtra("id", t.id).putExtra("title", t.title).putExtra("channel", t.channel)
            .putExtra("userId", t.userId).putExtra("docPath", t.docPath)
            .putExtra("previewPath", t.previewPath).putExtra("isPublic", t.isPublic)
            .putExtra("downloads", t.downloads)
    )

    fun openChannel(context: Context, userId: String, channel: String) = context.startActivity(
        Intent(context, ChannelActivity::class.java).putExtra("userId", userId).putExtra("channel", channel)
    )

    fun stats(t: Template) = "${t.downloads} বার ডাউনলোড" + (if (t.isPublic) "" else " · 🔒 প্রাইভেট")

    /** Title + Public/Private choice, used for posting and for editing. */
    fun ask(
        context: Context, heading: String, title: String, isPublic: Boolean, ok: String,
        onCancel: () -> Unit = {}, onOk: (String, Boolean) -> Unit
    ) {
        val pad = (16 * context.resources.displayMetrics.density).toInt()
        val box = LinearLayout(context)
        box.orientation = LinearLayout.VERTICAL
        box.setPadding(pad, pad / 2, pad, 0)
        val input = EditText(context)
        input.setText(title)
        input.setSelectAllOnFocus(true)
        input.hint = "টাইটেল"
        input.maxLines = 1
        val group = RadioGroup(context)
        val pub = RadioButton(context)
        pub.id = View.generateViewId()
        pub.text = "পাবলিক — সবাই দেখতে ও ব্যবহার করতে পারবে"
        val priv = RadioButton(context)
        priv.id = View.generateViewId()
        priv.text = "প্রাইভেট — শুধু আপনি দেখতে পারবেন"
        group.addView(pub)
        group.addView(priv)
        group.check(if (isPublic) pub.id else priv.id)
        box.addView(input)
        box.addView(group)
        AlertDialog.Builder(context).setTitle(heading).setView(box)
            .setPositiveButton(ok) { _, _ ->
                val t = input.text.toString().trim()
                if (t.isEmpty() || t.length > 100) {
                    Toast.makeText(context, "টাইটেল ১ থেকে ১০০ অক্ষরের হতে হবে", Toast.LENGTH_SHORT).show()
                    ask(context, heading, t, group.checkedRadioButtonId == pub.id, ok, onCancel, onOk)
                } else {
                    onOk(t, group.checkedRadioButtonId == pub.id)
                }
            }
            .setNegativeButton("বাতিল") { _, _ -> onCancel() }
            .setOnCancelListener { onCancel() }
            .show()
    }
}

/** The two-column grid card: preview, title, channel, downloads. */
class TemplateGridAdapter(
    private val items: List<Template>,
    private val showChannel: Boolean,
    private val onOpen: (Template) -> Unit,
    private val onChannel: (Template) -> Unit,
    private val onLong: ((Template) -> Unit)? = null
) : RecyclerView.Adapter<TemplateGridAdapter.Holder>() {

    class Holder(val b: ItemTemplateBinding) : RecyclerView.ViewHolder(b.root)

    override fun getItemCount() = items.size

    override fun onCreateViewHolder(parent: ViewGroup, type: Int) =
        Holder(ItemTemplateBinding.inflate(LayoutInflater.from(parent.context), parent, false))

    override fun onBindViewHolder(holder: Holder, position: Int) {
        val t = items[position]
        val b = holder.b
        b.tvTitle.text = t.title
        b.tvCount.text = t.downloads.toString()
        b.tvPrivate.visibility = if (t.isPublic) View.GONE else View.VISIBLE
        b.tvChannel.text = t.channel
        b.tvAvatarMini.text = t.channel.trim().take(1).uppercase()
        if (showChannel) {
            b.channelBox.visibility = View.VISIBLE
            b.channelBox.setOnClickListener { onChannel(t) }
        } else {
            b.channelBox.visibility = View.GONE
            b.channelBox.setOnClickListener(null)
        }
        Previews.load(t.previewPath, b.ivPreview)
        b.root.setOnClickListener { onOpen(t) }
        val long = onLong
        if (long != null) {
            b.root.setOnLongClickListener {
                long(t)
                true
            }
        } else {
            b.root.setOnLongClickListener(null)
            b.root.isLongClickable = false
        }
    }
}
