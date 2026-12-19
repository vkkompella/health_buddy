package com.klabs.myapplication

import android.Manifest
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Bundle
import android.webkit.*
import androidx.activity.ComponentActivity
import androidx.activity.compose.BackHandler
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.viewinterop.AndroidView

private const val ORIGIN = "https://appassets.androidplatform.net"

class MainActivity : ComponentActivity() {
    private lateinit var browser: WebView
    private var pending: PermissionRequest? = null
    private val camera = registerForActivityResult(ActivityResultContracts.RequestPermission()) { ok ->
        pending?.let { if (ok) it.grant(arrayOf(PermissionRequest.RESOURCE_VIDEO_CAPTURE)) else it.deny() }
        pending = null
    }

    private var locationPrompt: GeolocationPermissions.Callback? = null
    private val location = registerForActivityResult(ActivityResultContracts.RequestPermission()) { ok ->
        locationPrompt?.invoke(ORIGIN, ok, false)
        locationPrompt = null
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        browser = WebView(this).apply {
            settings.javaScriptEnabled = true
            settings.domStorageEnabled = true
            settings.allowFileAccess = false
            settings.allowContentAccess = false
            settings.userAgentString += " Sprout/1.0"
            webChromeClient = object : WebChromeClient() {
                override fun onGeolocationPermissionsShowPrompt(origin: String, callback: GeolocationPermissions.Callback) {
                    val permission = Manifest.permission.ACCESS_COARSE_LOCATION
                    when {
                        origin != ORIGIN || locationPrompt != null -> callback.invoke(origin, false, false)
                        checkSelfPermission(permission) == PackageManager.PERMISSION_GRANTED -> callback.invoke(origin, true, false)
                        else -> {
                            locationPrompt = callback
                            location.launch(permission)
                        }
                    }
                }

                override fun onPermissionRequest(request: PermissionRequest) {
                    val video = PermissionRequest.RESOURCE_VIDEO_CAPTURE
                    when {
                        request.origin.toString().trimEnd('/') != ORIGIN ||
                            video !in request.resources || pending != null -> request.deny()
                        checkSelfPermission(Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED ->
                            request.grant(arrayOf(video))
                        else -> {
                            pending = request
                            camera.launch(Manifest.permission.CAMERA)
                        }
                    }
                }
                override fun onPermissionRequestCanceled(request: PermissionRequest) {
                    if (pending == request) pending = null
                }
            }
            webViewClient = object : WebViewClient() {
                override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
                    if (request.isForMainFrame && request.hasGesture() && request.url.scheme == "https") {
                        runCatching { startActivity(Intent(Intent.ACTION_VIEW, request.url)) }
                    }
                    return true
                }
                override fun shouldInterceptRequest(view: WebView, request: WebResourceRequest): WebResourceResponse? {
                    val uri = request.url
                    if (BuildConfig.DEBUG && uri.scheme == "http" && uri.host == "127.0.0.1" &&
                        uri.port == 4174 && uri.path == "/api/state" && !request.isForMainFrame) return null
                    if (uri.scheme == "https" && uri.host == "world.openfoodfacts.org" && !request.isForMainFrame) return null
                    if (!request.isForMainFrame && uri.scheme == "https" &&
                        uri.host == "health-buddy-track-8f3.vk-kompella.chatgpt.site" &&
                        uri.path == "/api/billing/activate") return null
                    val path = uri.path.orEmpty().removePrefix("/")
                    val stream = if (uri.host == "appassets.androidplatform.net" && ".." !in path)
                        runCatching { assets.open(path) }.getOrNull() else null
                    val mime = when (path.substringAfterLast('.')) {
                        "js" -> "application/javascript"
                        "svg" -> "image/svg+xml"
                        "woff2" -> "font/woff2"
                        else -> MimeTypeMap.getSingleton().getMimeTypeFromExtension(path.substringAfterLast('.'))
                    }
                    return WebResourceResponse(mime ?: "text/plain", "UTF-8", stream)
                }
            }
            loadUrl(if (BuildConfig.DEBUG) "$ORIGIN/index.html?demo=1" else "$ORIGIN/index.html")
        }
        setContent {
            AndroidView(factory = { browser }, modifier = Modifier.fillMaxSize().safeDrawingPadding())
            BackHandler {
                browser.evaluateJavascript("window.dismissLayer?.() || false") { if (it != "true") finish() }
            }
        }
    }

    override fun onPause() {
        browser.evaluateJavascript("window.stopCamera?.()", null)
        browser.onPause()
        super.onPause()
    }

    override fun onRestart() {
        super.onRestart()
        browser.evaluateJavascript("window.restartSession?.()", null)
    }

    override fun onResume() {
        super.onResume()
        browser.onResume()
    }

    override fun onDestroy() {
        browser.destroy()
        super.onDestroy()
    }
}
