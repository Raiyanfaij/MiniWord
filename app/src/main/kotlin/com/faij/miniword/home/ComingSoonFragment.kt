package com.faij.miniword.home

import android.os.Bundle
import android.view.Gravity
import android.view.LayoutInflater
import android.view.ViewGroup
import android.widget.TextView
import androidx.core.os.bundleOf
import androidx.fragment.app.Fragment

class ComingSoonFragment : Fragment() {
    override fun onCreateView(i: LayoutInflater, c: ViewGroup?, s: Bundle?) =
        TextView(requireContext()).apply {
            text = "${arguments?.getString("name")} শীঘ্রই আসছে"
            textSize = 18f
            gravity = Gravity.CENTER
        }

    companion object {
        fun of(name: String) = ComingSoonFragment().apply { arguments = bundleOf("name" to name) }
    }
}
