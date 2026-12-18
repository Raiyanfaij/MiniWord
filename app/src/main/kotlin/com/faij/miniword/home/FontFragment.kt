package com.faij.miniword.home

import android.os.Bundle
import android.view.LayoutInflater
import android.view.View
import android.view.ViewGroup
import android.widget.Button
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import android.widget.Toast
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AlertDialog
import androidx.fragment.app.Fragment
import com.faij.miniword.editor.Fonts
import java.io.File

class FontFragment : Fragment() {

    private var list: LinearLayout? = null

    private val picker =
        registerForActivityResult(ActivityResultContracts.OpenDocument()) { uri ->
            if (uri == null) return@registerForActivityResult
            val ok = runCatching { Fonts.add(requireContext(), uri) }.isSuccess
            Toast.makeText(context, if (ok) "ফন্ট যুক্ত হয়েছে" else "সঠিক TTF/OTF ফাইল দিন", Toast.LENGTH_SHORT).show()
            refresh()
        }

    override fun onCreateView(i: LayoutInflater, c: ViewGroup?, s: Bundle?): View {
        val column = LinearLayout(requireContext()).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(40, 40, 40, 40)
        }
        list = column
        refresh()
        return ScrollView(requireContext()).apply { addView(column) }
    }

    override fun onDestroyView() {
        list = null
        super.onDestroyView()
    }

    private fun refresh() {
        val column = list ?: return
        val context = requireContext()
        column.removeAllViews()
        column.addView(Button(context).apply {
            text = "+ নতুন TTF ফন্ট যুক্ত করুন"
            setOnClickListener { picker.launch(arrayOf("*/*")) }
        })
        Fonts.list(context).forEach { name ->
            column.addView(TextView(context).apply {
                text = "${name.substringBeforeLast('.')}\nআমার বাংলা · Abc 123 · العربية"
                textSize = 18f
                setPadding(0, 28, 0, 28)
                runCatching { typeface = Fonts.typeface(context, name) }
                val added = File(Fonts.userDir(context), name)
                if (added.exists()) setOnLongClickListener {
                    AlertDialog.Builder(context).setTitle("ফন্টটি মুছবেন?")
                        .setPositiveButton("মুছুন") { _, _ -> added.delete(); refresh() }
                        .setNegativeButton("বাতিল", null).show()
                    true
                }
            })
        }
    }
}
