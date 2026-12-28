package com.kelegn.generated

import android.os.Bundle
import android.view.ViewGroup
import android.widget.Button
import android.widget.LinearLayout
import android.widget.Toast
import android.webkit.WebResourceRequest
import android.webkit.WebView
import android.webkit.WebViewClient
import android.webkit.JavascriptInterface
import androidx.appcompat.app.AppCompatActivity
import androidx.biometric.BiometricManager
import androidx.biometric.BiometricPrompt
import androidx.core.content.ContextCompat
import androidx.webkit.WebViewAssetLoader
import org.json.JSONObject

class MainActivity : AppCompatActivity() {
    private lateinit var webView: WebView

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        val layout = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
        }
        val biometricButton = Button(this).apply {
            text = "Confirmer avec biométrie"
            setOnClickListener { authenticateBiometric() }
        }
        webView = WebView(this).apply {
            settings.javaScriptEnabled = true
            settings.domStorageEnabled = true
            webViewClient = secureAssetClient()
            addJavascriptInterface(BiometricBridge(), "KgBiometricBridge")
        }

        layout.addView(
            biometricButton,
            LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.WRAP_CONTENT
            )
        )
        layout.addView(
            webView,
            LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                0,
                1f
            )
        )
        setContentView(layout)
        webView.loadUrl(
            "https://appassets.androidplatform.net/assets/www/apps/${BuildConfig.APP_SLUG}/index.html"
        )
    }

    private fun secureAssetClient(): WebViewClient {
        val assetLoader = WebViewAssetLoader.Builder()
            .addPathHandler(
                "/assets/",
                WebViewAssetLoader.AssetsPathHandler(this)
            )
            .build()

        return object : WebViewClient() {
            override fun shouldOverrideUrlLoading(
                view: WebView,
                request: WebResourceRequest
            ) = request.url.host != "appassets.androidplatform.net"

            override fun shouldInterceptRequest(
                view: WebView,
                request: WebResourceRequest
            ) = assetLoader.shouldInterceptRequest(request.url)
        }
    }

    private fun canAuthenticateBiometric() =
        BiometricManager.from(this).canAuthenticate(
            BiometricManager.Authenticators.BIOMETRIC_STRONG
        ) == BiometricManager.BIOMETRIC_SUCCESS

    private fun authenticateBiometric(
        reason: String = "Confirmer votre identité",
        onResult: ((Boolean, String) -> Unit)? = null
    ) {
        if (!canAuthenticateBiometric()) {
            val message = "Aucune biométrie forte n'est configurée."
            onResult?.invoke(false, message)
                ?: Toast.makeText(this, message, Toast.LENGTH_LONG).show()
            return
        }
        val prompt = BiometricPrompt(
            this,
            ContextCompat.getMainExecutor(this),
            object : BiometricPrompt.AuthenticationCallback() {
                override fun onAuthenticationSucceeded(result: BiometricPrompt.AuthenticationResult) {
                    onResult?.invoke(true, "Identité confirmée.")
                        ?: Toast.makeText(this@MainActivity, "Identité confirmée.", Toast.LENGTH_SHORT).show()
                }

                override fun onAuthenticationError(errorCode: Int, errString: CharSequence) {
                    onResult?.invoke(false, errString.toString())
                        ?: Toast.makeText(this@MainActivity, errString, Toast.LENGTH_SHORT).show()
                }
            }
        )
        val promptInfo = BiometricPrompt.PromptInfo.Builder()
            .setTitle(reason)
            .setSubtitle("Authentification biométrique Android")
            .setNegativeButtonText("Annuler")
            .build()
        prompt.authenticate(promptInfo)
    }

    private inner class BiometricBridge {
        @JavascriptInterface
        fun isAvailable() = canAuthenticateBiometric()

        @JavascriptInterface
        fun authenticate(requestId: String, reason: String) {
            runOnUiThread {
                authenticateBiometric(reason) { success, message ->
                    val detail = JSONObject()
                        .put("id", requestId)
                        .put("success", success)
                        .put("message", message)
                        .toString()
                    webView.evaluateJavascript(
                        "window.dispatchEvent(new CustomEvent('kg-biometric-result',{detail:$detail}))",
                        null
                    )
                }
            }
        }
    }
}
