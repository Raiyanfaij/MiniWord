package com.faij.miniword

import android.os.Bundle
import androidx.appcompat.app.AppCompatActivity
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.updatePadding
import androidx.fragment.app.Fragment
import com.faij.miniword.databinding.ActivityMainBinding
import com.faij.miniword.home.ComingSoonFragment
import com.faij.miniword.home.HomeFragment

class MainActivity : AppCompatActivity() {

    private lateinit var binding: ActivityMainBinding

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        binding = ActivityMainBinding.inflate(layoutInflater)
        setContentView(binding.root)
        supportActionBar?.hide()
        ViewCompat.setOnApplyWindowInsetsListener(binding.root) { v, insets ->
            val b = insets.getInsets(WindowInsetsCompat.Type.systemBars())
            v.updatePadding(b.left, b.top, b.right, b.bottom)
            WindowInsetsCompat.CONSUMED
        }
        binding.bottomNav.setOnItemSelectedListener { show(it.itemId); true }
        show(binding.bottomNav.selectedItemId)
    }

    override fun onRestoreInstanceState(state: Bundle) {
        super.onRestoreInstanceState(state)
        show(binding.bottomNav.selectedItemId)
    }

    private fun show(id: Int) {
        val fm = supportFragmentManager
        val tag = "tab$id"
        val tx = fm.beginTransaction()
        fm.fragments.forEach { tx.hide(it) }
        val existing = fm.findFragmentByTag(tag)
        if (existing != null) tx.show(existing) else tx.add(R.id.container, create(id), tag)
        tx.commitNow()
    }

    private fun create(id: Int): Fragment = when (id) {
        R.id.home -> HomeFragment()
        R.id.template -> com.faij.miniword.template.TemplatesFragment()
        R.id.font -> com.faij.miniword.home.FontFragment()
        else -> ComingSoonFragment.of("Tutorial")
    }
}
