package com.finsquadapp

import android.speech.tts.TextToSpeech
import android.speech.tts.UtteranceProgressListener
import com.facebook.react.ReactPackage
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.uimanager.ViewManager
import java.util.Locale

/** Reads a text out with the phone's own voice (TextToSpeech): nothing leaves the phone. */
class SpeechModule(private val context: ReactApplicationContext) : ReactContextBaseJavaModule(context) {
  private var tts: TextToSpeech? = null
  private var ready = false
  private var run = 0
  private var lastId = ""
  private var done: Promise? = null

  override fun getName() = "Speech"

  /** Resolves true when the text was read to its end, false when it was stopped. */
  @Synchronized private fun finish(id: String?, toTheEnd: Boolean) {
    if (id != null && id != lastId) return // an earlier text, stopped to make room for this one
    done?.resolve(toTheEnd)
    done = null
    lastId = ""
  }

  private fun start(text: String, language: String, promise: Promise) {
    val engine = tts ?: return promise.reject("NO_VOICE", "This phone cannot read aloud")
    val locale = Locale.forLanguageTag(language)
    if (engine.isLanguageAvailable(locale) < TextToSpeech.LANG_AVAILABLE) return promise.reject("NO_VOICE", "This phone has no voice for this language")
    finish(null, false)
    engine.language = locale
    engine.setSpeechRate(0.9f)
    // One piece a line: the engine refuses a very long text.
    val parts = text.split("\n").map { it.trim() }.filter { it.isNotEmpty() }
    if (parts.isEmpty()) return promise.resolve(true)
    run += 1
    done = promise
    lastId = "$run-${parts.size - 1}"
    parts.forEachIndexed { i, part -> engine.speak(part, if (i == 0) TextToSpeech.QUEUE_FLUSH else TextToSpeech.QUEUE_ADD, null, "$run-$i") }
  }

  @ReactMethod fun speak(text: String, language: String, promise: Promise) {
    if (ready) return start(text, language, promise)
    tts = TextToSpeech(context) { status ->
      if (status != TextToSpeech.SUCCESS) {
        tts = null
        promise.reject("NO_VOICE", "This phone cannot read aloud")
      } else {
        ready = true
        tts?.setOnUtteranceProgressListener(object : UtteranceProgressListener() {
          override fun onStart(id: String?) {}
          override fun onDone(id: String?) = finish(id, true)
          @Deprecated("Deprecated in Java") override fun onError(id: String?) = finish(id, false)
          override fun onStop(id: String?, interrupted: Boolean) = finish(id, false)
        })
        start(text, language, promise)
      }
    }
  }

  @ReactMethod fun stop() {
    finish(null, false)
    tts?.stop()
  }

  override fun invalidate() {
    tts?.shutdown()
    tts = null
    ready = false
    super.invalidate()
  }
}

class SpeechPackage : ReactPackage {
  override fun createNativeModules(context: ReactApplicationContext): List<NativeModule> = listOf(SpeechModule(context))
  override fun createViewManagers(context: ReactApplicationContext): List<ViewManager<*, *>> = emptyList()
}
