package co.edu.unal.sedimentos.gestion_sedimentos

import android.app.Activity
import android.content.Intent
import io.flutter.embedding.android.FlutterActivity
import io.flutter.embedding.engine.FlutterEngine
import io.flutter.plugin.common.MethodChannel

class MainActivity : FlutterActivity() {
    private var pending: MethodChannel.Result? = null
    private var csv: String? = null
    override fun configureFlutterEngine(flutterEngine: FlutterEngine) {
        super.configureFlutterEngine(flutterEngine)
        MethodChannel(flutterEngine.dartExecutor.binaryMessenger, "co.edu.unal.sedimentos/export").setMethodCallHandler { call, result ->
            if (call.method != "saveCsv") { result.notImplemented(); return@setMethodCallHandler }
            if (pending != null) { result.error("BUSY", "Ya hay una exportación abierta.", null); return@setMethodCallHandler }
            val name = call.argument<String>("name")
            val content = call.argument<String>("csv")
            if (name == null || !Regex("[a-z0-9_-]+\\.csv").matches(name) || content == null || content.toByteArray(Charsets.UTF_8).size > 2000000) {
                result.error("INVALID", "Archivo no válido.", null); return@setMethodCallHandler
            }
            pending = result; csv = content
            try {
                val intent = Intent(Intent.ACTION_CREATE_DOCUMENT).apply {
                    addCategory(Intent.CATEGORY_OPENABLE)
                    type = "text/csv"
                    putExtra(Intent.EXTRA_TITLE, name)
                }
                startActivityForResult(intent, 4101)
            } catch (e: Exception) { pending = null; csv = null; result.error("SAVE", "No se pudo abrir el selector de archivos.", null) }
        }
    }
    @Deprecated("Android compatibility callback")
    override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
        super.onActivityResult(requestCode, resultCode, data)
        if (requestCode != 4101) return
        val result = pending ?: return
        val content = csv
        pending = null; csv = null
        if (resultCode != Activity.RESULT_OK || data?.data == null) { result.success(false); return }
        try {
            val stream = contentResolver.openOutputStream(data.data!!) ?: throw IllegalStateException()
            stream.use { it.write((content ?: "").toByteArray(Charsets.UTF_8)) }
            result.success(true)
        } catch (e: Exception) { result.error("SAVE", "No se pudo guardar el archivo seleccionado.", null) }
    }
    override fun onDestroy() { pending?.error("CLOSED", "La ventana de exportación se cerró.", null); pending = null; csv = null; super.onDestroy() }
}
