package com.faij.miniword.home

import android.content.ClipData
import android.content.Intent
import androidx.core.content.FileProvider
import android.os.Bundle
import android.text.format.DateFormat
import android.view.LayoutInflater
import android.view.View
import android.view.ViewGroup
import android.widget.EditText
import android.widget.PopupMenu
import android.widget.Toast
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AlertDialog
import androidx.fragment.app.Fragment
import androidx.recyclerview.widget.LinearLayoutManager
import androidx.recyclerview.widget.RecyclerView
import com.faij.miniword.databinding.FragmentHomeBinding
import com.faij.miniword.databinding.ItemRecentFileBinding
import com.faij.miniword.editor.EditorActivity
import com.faij.miniword.editor.Projects
import com.faij.miniword.template.Supabase
import java.io.File

class HomeFragment : Fragment() {

    private var binding: FragmentHomeBinding? = null
    private val adapter = RecentAdapter()

    private val picker =
        registerForActivityResult(ActivityResultContracts.OpenDocument()) { uri ->
            if (uri == null) return@registerForActivityResult
            runCatching { open(Projects.import(requireContext(), uri)) }.onFailure {
                Toast.makeText(context, "ফাইলটি খোলা যায়নি (HTML, TXT বা PWDOC দিন)", Toast.LENGTH_LONG).show()
            }
        }

    override fun onCreateView(i: LayoutInflater, c: ViewGroup?, s: Bundle?): View =
        FragmentHomeBinding.inflate(i, c, false).also { binding = it }.root

    override fun onViewCreated(view: View, s: Bundle?) {
        val b = binding!!
        b.btnCreateNew.setOnClickListener { open(null) }
        b.btnImportFile.setOnClickListener { picker.launch(arrayOf("*/*")) }
        b.recyclerRecentFiles.layoutManager = LinearLayoutManager(requireContext())
        b.recyclerRecentFiles.adapter = adapter
    }

    override fun onResume() {
        super.onResume()
        refresh()
    }

    override fun onDestroyView() {
        binding = null
        super.onDestroyView()
    }

    private fun open(file: File?) =
        startActivity(Intent(requireContext(), EditorActivity::class.java).putExtra("file", file?.name))

    private fun refresh() {
        adapter.files = Projects.list(requireContext())
        adapter.notifyDataSetChanged()
        binding?.txtNoRecentFiles?.visibility = if (adapter.files.isEmpty()) View.VISIBLE else View.GONE
    }

    private fun share(file: File, asHtml: Boolean) {
        runCatching {
            val context = requireContext()
            val uri = FileProvider.getUriForFile(
                context, "${context.packageName}.files",
                if (asHtml) Projects.toHtml(context, file) else Projects.toPwdoc(context, file)
            )
            val send = Intent(Intent.ACTION_SEND).setType(if (asHtml) "text/html" else "application/octet-stream")
                .putExtra(Intent.EXTRA_STREAM, uri)
                .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
            send.clipData = ClipData.newRawUri("", uri)
            startActivity(Intent.createChooser(send, "শেয়ার করুন"))
        }.onFailure {
            Toast.makeText(context, "শেয়ার করা যায়নি", Toast.LENGTH_SHORT).show()
        }
    }

    private fun menu(anchor: View, file: File) = PopupMenu(requireContext(), anchor).apply {
        menu.add("Post to Template")
        menu.add("Share project (.pwdoc)")
        menu.add("Share as web page (HTML)")
        menu.add("Rename")
        menu.add("Delete")
        setOnMenuItemClickListener {
            if (it.title == "Post to Template") {
                Supabase.init(requireContext())
                if (!Supabase.loggedIn) {
                    Toast.makeText(context, "আগে Template ট্যাবে লগইন করুন", Toast.LENGTH_LONG).show()
                } else {
                    startActivity(
                        Intent(requireContext(), EditorActivity::class.java)
                            .putExtra("file", file.name).putExtra("publish", true)
                    )
                }
                return@setOnMenuItemClickListener true
            }
            if (it.title == "Share project (.pwdoc)" || it.title == "Share as web page (HTML)") {
                share(file, it.title == "Share as web page (HTML)")
                return@setOnMenuItemClickListener true
            }
            val dialog = AlertDialog.Builder(requireContext()).setNegativeButton("বাতিল", null)
            if (it.title == "Delete") {
                dialog.setTitle("ফাইলটি মুছবেন?").setPositiveButton("মুছুন") { _, _ ->
                    file.delete()
                    refresh()
                }
            } else {
                val input = EditText(requireContext()).apply { setText(Projects.title(file)) }
                dialog.setTitle("নতুন নাম").setView(input).setPositiveButton("সেভ") { _, _ ->
                    Projects.rename(file, input.text.toString())
                    refresh()
                }
            }
            dialog.show()
            true
        }
    }.show()

    private inner class RecentAdapter : RecyclerView.Adapter<Holder>() {
        var files: List<File> = emptyList()
        override fun getItemCount() = files.size
        override fun onCreateViewHolder(parent: ViewGroup, type: Int) =
            Holder(ItemRecentFileBinding.inflate(layoutInflater, parent, false))

        override fun onBindViewHolder(holder: Holder, position: Int) {
            val file = files[position]
            holder.item.tvFileName.text = Projects.title(file)
            holder.item.tvFileDate.text = DateFormat.format("dd MMM yyyy, hh:mm a", file.lastModified())
            holder.item.root.setOnClickListener { open(file) }
            holder.item.btnMoreOptions.setOnClickListener { menu(it, file) }
        }
    }

    private class Holder(val item: ItemRecentFileBinding) : RecyclerView.ViewHolder(item.root)
}
